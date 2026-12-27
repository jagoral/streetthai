---------------------------- MODULE AccountAreas ----------------------------
(*
  Several people can use one browser, and what one of them learned never reaches the account of another.

  Promise: what was learned while an account was signed in reaches that account and no other one. What was
  learned while nobody was signed in reaches the account that signs in first, or after a sign-out or an
  ended session, the account whose owner said "yes, this is mine". Nothing that was learned is lost.

  Governing ADR:
    docs/adr/0008-better-auth-and-rxdb-sync.md, "Each owner has an area in the browser"

  Covered paths (correspondence targets):
    none yet. The change that adds the areas to apps/web names its functions here and confirms them.

  Last confirmed sync commit:
    none yet: this model lands before the code

  Bounds: two tabs, two accounts, four areas, one crash and one loss of localStorage. AccountAreas.cfg
  allows two facts and two sign-ins; tools/tla/rule-proofs.ts adds one fact with three sign-ins. Two facts
  with three sign-ins held on 27 Dec 2026.

  Rules: WITHOUT takes rules out. AccountAreas.cfg takes none. tools/tla/check-rules.ts takes out one after
  the other and demands that the model then breaks the promise that the rule keeps.

  Assumptions & exclusions:
    - A fact is anything that travels: a phrase heard, a day, a save. How two of them join: SavedSync.tla and
      the property tests of packages/progress.
    - A fact counts as learned once its write is on disk. A tap in a tab that is no longer current writes
      nothing: the tab loads the current area first.
    - Signing in holds one lock, so two sign-ins never interleave. All else runs beside it.
    - Moving the facts of a "yes" is one step here. The code copies them before it clears them. A crash in
      between leaves a copy behind, and the next person to sign in is asked about it once more.
    - The browser drops localStorage as a whole: the pointer, the owners and the sessions, but not the
      databases. An area other than the first one cannot be found again after that, and what only it held
      is gone.
    - The server knows who asks: a token of one account never writes into another one.
*)

EXTENDS Integers, FiniteSets, TLC

CONSTANTS TABS, ACCOUNTS, NOBODY, MAX_FACTS, MAX_AREAS, MAX_SIGN_INS, MAX_CRASHES, MAX_LOST_KEYS, WITHOUT

Rules == {
  "each area has its own names",
  "the owner is written before the session",
  "signing in reads the owner again under the lock",
  "what was learned after a sign-out is asked about",
  "the owner is also in the database",
  "an area is deleted only when all of it was sent",
  "an area is deleted only when no tab holds it"
}
ASSUME WITHOUT \subseteq Rules
Has(rule) == rule \notin WITHOUT

Alike == Permutations(TABS) \cup Permutations(ACCOUNTS)
Facts == 1..MAX_FACTS
Areas == 1..MAX_AREAS
Owners == ACCOUNTS \cup {NOBODY}
NoRequest == [who |-> NOBODY, area |-> 0, facts |-> {}, isBack |-> FALSE]
NoWrite == [fact |-> 0, area |-> 0, isLate |-> FALSE]
NoSignIn == [who |-> NOBODY, saw |-> NOBODY, target |-> 0]

VARIABLES
  current,   \* the pointer: the area that the browser uses
  made,      \* how many areas were ever made; their names are never used again
  exists,    \* the areas that are there
  owner,     \* per area: its owner in localStorage
  dbOwner,   \* per area: its owner in the database
  session,   \* per area: the account that is signed in there
  isFirst,   \* per area: nobody has signed out in this browser before it was made
  facts,     \* per area: what belongs to its owner, or to nobody yet
  late,      \* per area: what was learned after the session of its owner ended
  sent,      \* per area: what the server confirmed
  tabArea,   \* per tab: the area that it loaded
  writing,   \* per tab: a write that is on its way to the disk
  request,   \* per tab: an exchange that is on its way
  signIn,    \* per tab: a sign-in that is on its way
  account,   \* per account: what the server holds
  learned,   \* the facts that are on disk
  mayGo,     \* per fact: the one account that may get it, or NOBODY while nobody may
  signIns, crashes, lostKeys

browser == <<current, made, exists, owner, dbOwner, session, isFirst>>
contents == <<facts, late, sent>>
truth == <<account, learned, mayGo>>
counts == <<signIns, crashes, lostKeys>>
vars == <<browser, contents, tabArea, writing, request, signIn, truth, counts>>

OwnerOf(a) ==
  IF owner[a] # NOBODY THEN owner[a]
  ELSE IF Has("the owner is also in the database") THEN dbOwner[a] ELSE NOBODY

\* Where a tab writes. Without names of their own all areas share one place.
PlaceOf(a) == IF Has("each area has its own names") THEN a ELSE current

\* Whom the learner of a new fact is taken for. Only the promises read it.
WhoIsHere(a) == IF session[a] # NOBODY THEN session[a] ELSE OwnerOf(a)

Init ==
  /\ current = 1 /\ made = 1 /\ exists = {1}
  /\ owner = [a \in Areas |-> NOBODY] /\ dbOwner = [a \in Areas |-> NOBODY]
  /\ session = [a \in Areas |-> NOBODY]
  /\ isFirst = [a \in Areas |-> a = 1]
  /\ facts = [a \in Areas |-> {}] /\ late = [a \in Areas |-> {}] /\ sent = [a \in Areas |-> {}]
  /\ tabArea = [t \in TABS |-> 1]
  /\ writing = [t \in TABS |-> NoWrite]
  /\ request = [t \in TABS |-> NoRequest]
  /\ signIn = [t \in TABS |-> NoSignIn]
  /\ account = [x \in ACCOUNTS |-> {}]
  /\ learned = {}
  /\ mayGo = [f \in Facts |-> NOBODY]
  /\ signIns = 0 /\ crashes = 0 /\ lostKeys = 0

----------------------------------------------------------------------------

\* A tap: the tab checks the pointer and the session, and its write is on its way.
Learn(t) ==
  /\ tabArea[t] = current /\ writing[t] = NoWrite
  /\ \E f \in Facts :
       /\ f \notin learned /\ \A u \in TABS : writing[u].fact # f
       /\ \A g \in 1..(f - 1) : g \in learned \/ \E u \in TABS : writing[u].fact = g
       /\ writing' = [writing EXCEPT ![t] =
            [fact |-> f, area |-> current, isLate |-> session[current] = NOBODY /\ OwnerOf(current) # NOBODY]]
       /\ mayGo' = [mayGo EXCEPT ![f] = WhoIsHere(current)]
  /\ UNCHANGED <<browser, contents, tabArea, request, signIn, account, learned, counts>>

\* The write reaches the disk, whatever happened meanwhile. A guest who taps while somebody signs in counts
\* as that somebody.
Write(t) ==
  /\ writing[t] # NoWrite
  /\ LET w == writing[t]
         place == PlaceOf(w.area) IN
     /\ facts' = IF place \in exists /\ ~w.isLate THEN [facts EXCEPT ![place] = @ \cup {w.fact}] ELSE facts
     /\ late' = IF place \in exists /\ w.isLate THEN [late EXCEPT ![place] = @ \cup {w.fact}] ELSE late
     /\ learned' = learned \cup {w.fact}
     /\ mayGo' = IF mayGo[w.fact] = NOBODY THEN [mayGo EXCEPT ![w.fact] = WhoIsHere(w.area)] ELSE mayGo
  /\ writing' = [writing EXCEPT ![t] = NoWrite]
  /\ UNCHANGED <<browser, sent, tabArea, request, signIn, account, counts>>

\* A tab whose area is no longer current loads the current one.
Load(t) ==
  /\ tabArea[t] # current /\ writing[t] = NoWrite /\ signIn[t] = NoSignIn
  /\ tabArea' = [tabArea EXCEPT ![t] = current]
  /\ request' = [request EXCEPT ![t] = NoRequest]
  /\ UNCHANGED <<browser, contents, writing, signIn, truth, counts>>

Send(t) ==
  LET a == tabArea[t] IN
  /\ request[t] = NoRequest /\ a \in exists /\ session[a] # NOBODY
  /\ request' = [request EXCEPT ![t] = [who |-> session[a], area |-> a, facts |-> facts[a], isBack |-> FALSE]]
  /\ UNCHANGED <<browser, contents, tabArea, writing, signIn, truth, counts>>

Apply(t) ==
  LET r == request[t] IN
  /\ r # NoRequest /\ ~r.isBack
  /\ account' = [account EXCEPT ![r.who] = @ \cup r.facts]
  /\ request' = [request EXCEPT ![t] = [r EXCEPT !.facts = account'[r.who], !.isBack = TRUE]]
  /\ UNCHANGED <<browser, contents, tabArea, writing, signIn, learned, mayGo, counts>>

Receive(t) ==
  LET r == request[t]
      place == PlaceOf(r.area) IN
  /\ r # NoRequest /\ r.isBack
  /\ facts' = IF place \in exists THEN [facts EXCEPT ![place] = @ \cup r.facts] ELSE facts
  /\ sent' = IF place \in exists THEN [sent EXCEPT ![place] = @ \cup r.facts] ELSE sent
  /\ request' = [request EXCEPT ![t] = NoRequest]
  /\ UNCHANGED <<browser, late, tabArea, writing, signIn, truth, counts>>

----------------------------------------------------------------------------

\* The email code was right. Until the lock is free, other tabs may change the browser.
StartSignIn(t) ==
  /\ signIns < MAX_SIGN_INS /\ signIn[t] = NoSignIn
  /\ tabArea[t] = current /\ session[current] = NOBODY
  /\ \E x \in ACCOUNTS :
       signIn' = [signIn EXCEPT ![t] = [who |-> x, saw |-> OwnerOf(current), target |-> 0]]
  /\ signIns' = signIns + 1
  /\ UNCHANGED <<browser, contents, tabArea, writing, request, truth, crashes, lostKeys>>

LockIsFree == \A t \in TABS : signIn[t].target = 0

\* Chooses the area of the account and writes the first half: its owner, before there is a session.
ChooseArea(t) ==
  LET x == signIn[t].who
      seen == IF Has("signing in reads the owner again under the lock") THEN OwnerOf(current) ELSE signIn[t].saw
      loose == IF seen = NOBODY THEN facts[current] ELSE late[current]
      mustAsk == loose # {} /\ seen # x /\ ~(seen = NOBODY /\ isFirst[current])
      mine == {a \in exists \ {current} : OwnerOf(a) = x} IN
  /\ x # NOBODY /\ LockIsFree
  /\ \E saysYes \in BOOLEAN :
       LET asked == mustAsk /\ Has("what was learned after a sign-out is asked about")
           takes == ~asked \/ saysYes
           stays == seen = x \/ (seen = NOBODY /\ takes /\ mine = {})
           target == IF stays THEN current ELSE IF mine # {} THEN CHOOSE a \in mine : TRUE ELSE made + 1
           moves == IF stays \/ ~takes THEN {} ELSE loose
           given == IF ~takes \/ (mustAsk /\ ~asked) THEN {}
                    ELSE {f \in loose : seen # NOBODY \/ mayGo[f] = NOBODY} IN
       /\ ~asked => saysYes
       /\ target \in Areas
       /\ signIn' = [signIn EXCEPT ![t].target = target]
       /\ made' = IF target > made THEN target ELSE made
       /\ exists' = exists \cup {target}
       /\ IF Has("the owner is written before the session")
          THEN /\ owner' = [owner EXCEPT ![target] = x]
               /\ dbOwner' = [dbOwner EXCEPT ![target] = x]
               /\ UNCHANGED <<session, current>>
          ELSE /\ session' = [session EXCEPT ![target] = x, ![current] = IF target = current THEN x ELSE NOBODY]
               /\ current' = target
               /\ UNCHANGED <<owner, dbOwner>>
       /\ facts' = [a \in Areas |->
            CASE a = target -> facts[a] \cup moves \cup (IF seen = x THEN late[a] ELSE {})
              [] a = current /\ seen = NOBODY -> facts[a] \ moves
              [] OTHER -> facts[a]]
       /\ late' = [a \in Areas |->
            CASE a = target /\ seen = x -> {}
              [] a = current /\ seen # NOBODY -> late[a] \ moves
              [] OTHER -> late[a]]
       /\ mayGo' = [f \in Facts |-> IF f \in given THEN x ELSE mayGo[f]]
  /\ UNCHANGED <<isFirst, sent, tabArea, writing, request, account, learned, counts>>

\* The second half: the session, and the pointer. The tab loads the area by itself.
FinishSignIn(t) ==
  LET x == signIn[t].who
      target == signIn[t].target IN
  /\ target # 0
  /\ IF Has("the owner is written before the session")
     THEN /\ session' = [session EXCEPT ![current] = NOBODY, ![target] = x]
          /\ current' = target
          /\ UNCHANGED <<owner, dbOwner>>
     ELSE /\ owner' = [owner EXCEPT ![target] = x]
          /\ dbOwner' = [dbOwner EXCEPT ![target] = x]
          /\ UNCHANGED <<session, current>>
  /\ signIn' = [signIn EXCEPT ![t] = NoSignIn]
  /\ UNCHANGED <<made, exists, isFirst, contents, tabArea, writing, request, truth, counts>>

\* The area of nobody is there again, or a new one is made.
SignOut(t) ==
  LET free == {a \in exists : OwnerOf(a) = NOBODY}
      next == IF free # {} THEN CHOOSE a \in free : TRUE ELSE made + 1 IN
  /\ tabArea[t] = current /\ session[current] # NOBODY /\ LockIsFree /\ next \in Areas
  /\ session' = [session EXCEPT ![current] = NOBODY]
  /\ current' = next
  /\ made' = IF next > made THEN next ELSE made
  /\ exists' = exists \cup {next}
  /\ UNCHANGED <<owner, dbOwner, isFirst, contents, tabArea, writing, request, signIn, truth, counts>>

SessionEnds ==
  /\ session[current] # NOBODY /\ LockIsFree
  /\ session' = [session EXCEPT ![current] = NOBODY]
  /\ UNCHANGED <<current, made, exists, owner, dbOwner, isFirst, contents, tabArea, writing, request, signIn, truth, counts>>

Delete(a) ==
  /\ a \in exists /\ a # current /\ OwnerOf(a) # NOBODY /\ LockIsFree
  /\ Has("an area is deleted only when all of it was sent") => facts[a] \subseteq sent[a] /\ late[a] = {}
  /\ Has("an area is deleted only when no tab holds it") => \A t \in TABS : tabArea[t] # a
  /\ exists' = exists \ {a}
  /\ facts' = [facts EXCEPT ![a] = {}] /\ late' = [late EXCEPT ![a] = {}] /\ sent' = [sent EXCEPT ![a] = {}]
  /\ UNCHANGED <<current, made, owner, dbOwner, session, isFirst, tabArea, writing, request, signIn, truth, counts>>

\* The tab is gone at any step, and opens again. What was not on disk yet does not count as learned.
Crash(t) ==
  /\ crashes < MAX_CRASHES
  /\ crashes' = crashes + 1
  /\ tabArea' = [tabArea EXCEPT ![t] = current]
  /\ writing' = [writing EXCEPT ![t] = NoWrite]
  /\ request' = [request EXCEPT ![t] = NoRequest]
  /\ signIn' = [signIn EXCEPT ![t] = NoSignIn]
  /\ UNCHANGED <<browser, contents, truth, signIns, lostKeys>>

\* The browser drops localStorage. Without a pointer the first area is the current one.
LoseKeys ==
  /\ lostKeys < MAX_LOST_KEYS
  /\ lostKeys' = lostKeys + 1
  /\ current' = 1
  /\ exists' = {1}
  /\ owner' = [a \in Areas |-> NOBODY]
  /\ session' = [a \in Areas |-> NOBODY]
  /\ dbOwner' = [a \in Areas |-> IF a = 1 /\ 1 \in exists THEN dbOwner[1] ELSE NOBODY]
  /\ facts' = [a \in Areas |-> IF a = 1 THEN facts[1] ELSE {}]
  /\ late' = [a \in Areas |-> IF a = 1 THEN late[1] ELSE {}]
  /\ sent' = [a \in Areas |-> IF a = 1 THEN sent[1] ELSE {}]
  /\ tabArea' = [t \in TABS |-> 1]
  /\ writing' = [t \in TABS |-> NoWrite]
  /\ request' = [t \in TABS |-> NoRequest]
  /\ signIn' = [t \in TABS |-> NoSignIn]
  /\ learned' = {f \in learned : f \in facts[1] \cup late[1] \/ \E x \in ACCOUNTS : f \in account[x]}
  /\ UNCHANGED <<made, isFirst, account, mayGo, signIns, crashes>>

Next ==
  \/ \E t \in TABS :
       \/ Learn(t) \/ Write(t) \/ Load(t) \/ Send(t) \/ Apply(t) \/ Receive(t)
       \/ StartSignIn(t) \/ ChooseArea(t) \/ FinishSignIn(t) \/ SignOut(t) \/ Crash(t)
  \/ SessionEnds
  \/ \E a \in Areas : Delete(a)
  \/ LoseKeys

Spec == Init /\ [][Next]_vars

----------------------------------------------------------------------------

TypeOK ==
  /\ current \in exists /\ exists \subseteq 1..made
  /\ \A a \in Areas : owner[a] \in Owners /\ session[a] \in Owners /\ facts[a] \cup late[a] \subseteq Facts
  /\ \A f \in Facts : mayGo[f] \in Owners

OnlyTheirOwn == \A x \in ACCOUNTS : \A f \in account[x] : mayGo[f] = x

NothingIsLost ==
  \A f \in learned :
    \/ \E x \in ACCOUNTS : f \in account[x]
    \/ \E a \in exists : f \in facts[a] \cup late[a]

\* What is not in its account yet lies in an area from which it still gets there.
AllGetsHome ==
  \A f \in learned :
    \/ mayGo[f] # NOBODY /\ f \in account[mayGo[f]]
    \/ \E a \in exists : f \in facts[a] \cup late[a] /\ OwnerOf(a) = mayGo[f]
=============================================================================
