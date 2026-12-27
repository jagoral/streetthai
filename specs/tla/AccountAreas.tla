---------------------------- MODULE AccountAreas ----------------------------
(*
  Several people can use one browser, and what one of them learned never reaches the account of another.

  Promise: what was learned while the owner of an area was signed in reaches that account and no other one. What was
  learned there after their session had ended, or in a tab from before the areas, joins it only after the owner said
  "yes, this is mine". After a no only what was new stays apart, for whoever learned it. What was learned in an area
  of nobody reaches the account whose owner said "yes, this is mine", and without that yes it stays apart. Nothing
  that was learned is lost, unless somebody removed the progress of an account from this browser with a confirmed tap.

  Governing ADR:
    docs/adr/0008-better-auth-and-rxdb-sync.md, "Each owner has an area in the browser"

  Covered paths (correspondence targets):
    - apps/web/src/lib/area-owners.ts: ChooseArea and FinishSignIn = enterArea, SignOut = leaveArea and leaveEndedArea,
        Remove = removeLeftProgress
    - apps/web/src/sync/exchange.ts: Send, Apply and Receive. The model lets two tabs do it at once, which the lock there
        forbids. An answer that comes after the sign-in has ended is thrown away, as in the code.
    - apps/web/src/sync/own-progress.ts: Look = find, SayYes and SayNo = its answers. vouched is vouchedKey, known is
        what the kept record holds, and offered is offeredToKey (apps/web/src/lib/area.ts)
    - apps/web/src/sync/delete-old-areas.ts: Delete = deleteOldAreas
    - apps/web/src/sync/area-hold.ts: tabArea, as other tabs see it
    - apps/web/src/sync/unclaimed.ts: Claim = the yes of findUnclaimed
        The area stays there without its facts, and Delete asks again whether all of it was sent. In the code the
        facts stay in it with a mark, and deleteOldAreas asks whether anything is new since the yes.
    - packages/db/lib/delete-db.ts, emptyDb: the first area is emptied and its database stays, because a tab from before
        the areas is in it without a lock. OldTabRemembers and OldTabWritesBack are such a tab: it keeps in its memory
        what the first area held, and can write it back after the area was emptied.

  Last confirmed sync commit:
    the change that asks about what was learned after a session had ended, for the functions above

  Bounds: two tabs, two accounts, four areas, one crash, one loss of localStorage and one removal. AccountAreas.cfg
  allows two facts and two sign-ins; tools/tla/rule-proofs.ts adds one fact with three sign-ins, and, for
  `bun run verify:sync-wide`, two facts with three sign-ins and no removal. One more run lets an old tab write once, without a crash or a loss.

  Rules: WITHOUT takes rules out. AccountAreas.cfg takes none. tools/tla/check-rules.ts takes out one after
  the other and demands that the model then breaks the promise that the rule keeps.

  Assumptions & exclusions:
    - A fact is anything that travels: a phrase heard, a day, a save. How two of them join: SavedSync.tla and
      the property tests of packages/progress.
    - A fact counts as learned once its write is on disk.
    - Nobody learns in the current area between a sign-in and the answer, because the question has no Close. When its
      code does not load, somebody can, and that then goes with the answer about the rest.
    - The question is answered truthfully.
    - A loss of localStorage is remembered until the question is answered, and phrases that are left are
      never the ones of whoever signs in next. In the code this is noteStorage in
      apps/web/src/lib/area.ts, lookForLeft in apps/web/src/sync/older-saves.ts, and lookForLeft in enterArea.
    - A tab can stay open during a loss. It is in stale until it loads anew, and writes nothing: check, whileKept
      and followArea in apps/web/src/lib/area.ts. A write to the database that had begun before the loss still
      lands there. In the code the look waits one second for it. The model lets it land before the loss instead, so
      it does not show what a slower one does; ADR-0008 states it.
    - A person who signed in before a release could ask is given an area of their own first: partFromUnsure in
      apps/web/src/lib/area-owners.ts. The model has no releases, so only tests hold that.
    - Signing in holds one lock, so two sign-ins never interleave. All else runs beside it.
    - Moving the facts of a "yes" is one step here. The code copies them before it clears them. After a crash in
      between a copy is left, and the question comes once more.
    - The browser drops localStorage as a whole: the pointer, the owners and the sessions, but not the databases. The
      app finds the databases of later areas by their names, and marks them as areas of nobody: findLaterAreas in
      apps/web/src/sync/older-saves.ts. A browser that cannot list its databases does not find them; the model has
      only browsers that can. What localStorage alone held is gone. The model keeps it, because more facts can only do
      more harm.
    - After a loss that left nothing in the first area, the browser counts as new: whoever signs in first gets that area
      and is asked about what a guest learned there. So signedOut begins again, although a later area can show that somebody signed out.
    - A sign-in that cannot read the database keeps the person in the area, and nothing is sent from it. At the next
      start with a readable database they get an area of their own before a page sees it: partBeforeUse. The model
      goes there at once.
    - Whoever learns before the device hears that the session has ended learns for its owner. The model ends a session
      on the device and on the server at once, so it does not show that moment. ADR-0008 states it.
    - The server knows who asks: a token of one account never writes into another one.
*)

EXTENDS Integers, FiniteSets, TLC

CONSTANTS TABS, ACCOUNTS, NOBODY, MAX_FACTS, MAX_AREAS, MAX_SIGN_INS, MAX_CRASHES, MAX_LOST_KEYS, MAX_REMOVALS, MAX_OLD_WRITES, WITHOUT

Rules == {
  "each area has its own names",
  "the owner is written before the session",
  "signing in reads the owner again under the lock",
  "what nobody claimed is joined only after a yes",
  "signing out opens an empty area",
  "a tab that stayed open during a loss writes nothing",
  "after a loss the databases of later areas are looked for",
  "an area is deleted only when all of it was sent",
  "an area is deleted only when no tab holds it",
  "only an area with an owner can be removed",
  "a removed area is never opened again",
  "what was learned while nobody was signed in is asked about",
  "what may be of somebody is offered to nobody else",
  "an answer counts only while the sign-in that asked lasts"
}
ASSUME WITHOUT \subseteq Rules
Has(rule) == rule \notin WITHOUT

Alike == Permutations(TABS) \cup Permutations(ACCOUNTS)
Facts == 1..MAX_FACTS
Areas == 1..MAX_AREAS
Owners == ACCOUNTS \cup {NOBODY}
NoRequest == [who |-> NOBODY, area |-> 0, facts |-> {}, asked |-> {}, isBack |-> FALSE]
NoWrite == [fact |-> 0, area |-> 0, wasFree |-> FALSE]
NoSignIn == [who |-> NOBODY, saw |-> NOBODY, target |-> 0, isNew |-> FALSE]

VARIABLES
  current,   \* the pointer: the area that the browser uses
  made,      \* how many areas were ever made; their names are never used again
  exists,    \* the areas that are there
  owner,     \* per area: its owner in localStorage
  session,   \* per area: the account that is signed in there
  isFirst,   \* per area: nobody has signed out in this browser before it was made
  facts,     \* per area: what belongs to its owner, or to nobody yet
  sent,      \* per area: what the server confirmed
  tabArea,   \* per tab: the area that it loaded
  writing,   \* per tab: a write that is on its way to the disk
  request,   \* per tab: an exchange that is on its way
  signIn,    \* per tab: a sign-in that is on its way
  account,   \* per account: what the server holds
  learned,   \* the facts that are on disk
  mayGo,     \* per fact: the one account that may get it, or NOBODY while nobody may
  needsYes,  \* the facts that somebody must claim first: learned signed out, after a sign-out or an ended session
  old,       \* the facts from before the last sign-out
  removed,   \* the areas that somebody removed with a confirmed tap; they go without the question what was sent
  givenUp,   \* the facts that went with such a tap
  stale,     \* the tabs that stayed open while localStorage was lost
  signedOut, \* somebody has signed out in this browser, as far as it can know
  signIns, crashes, lostKeys,
  vouched,   \* per area: the app knows that everything in it is of whoever is signed in there
  known,     \* per area: what was noted while that was so
  offered,   \* per area without an owner: the only account that is asked about it, or NOBODY for everybody
  memory,    \* what a tab from before the areas remembers of the first one
  oldWrites  \* how often that tab wrote it back

browser == <<current, made, exists, owner, session, isFirst>>
contents == <<facts, sent>>
removal == <<removed, givenUp>>
truth == <<account, learned, mayGo, needsYes, old, signedOut, removal>>
counts == <<signIns, crashes, lostKeys, stale>>
trust == <<vouched, known, offered>>
oldTab == <<memory, oldWrites>>
vars == <<browser, contents, tabArea, writing, request, signIn, truth, counts, trust, oldTab>>

\* Where a tab writes. Without names of their own all areas share one place.
PlaceOf(a) == IF Has("each area has its own names") THEN a ELSE current

Init ==
  /\ current = 1 /\ made = 1 /\ exists = {1}
  /\ owner = [a \in Areas |-> NOBODY]
  /\ session = [a \in Areas |-> NOBODY]
  /\ isFirst = [a \in Areas |-> a = 1]
  /\ facts = [a \in Areas |-> {}] /\ sent = [a \in Areas |-> {}]
  /\ tabArea = [t \in TABS |-> 1]
  /\ writing = [t \in TABS |-> NoWrite]
  /\ request = [t \in TABS |-> NoRequest]
  /\ signIn = [t \in TABS |-> NoSignIn]
  /\ account = [x \in ACCOUNTS |-> {}]
  /\ learned = {}
  /\ mayGo = [f \in Facts |-> NOBODY] /\ needsYes = {} /\ old = {} /\ signedOut = FALSE
  /\ removed = {} /\ givenUp = {}
  /\ signIns = 0 /\ crashes = 0 /\ lostKeys = 0 /\ stale = {}
  /\ vouched = [a \in Areas |-> FALSE] /\ known = [a \in Areas |-> {}] /\ offered = [a \in Areas |-> NOBODY]
  /\ memory = {} /\ oldWrites = 0

----------------------------------------------------------------------------

\* After a session has ended nobody knows who it is. While somebody signs in, a tap in that area counts as theirs.
WhoLearns(a) ==
  IF session[a] # NOBODY THEN session[a]
  ELSE IF \E t \in TABS : signIn[t].target = a THEN owner[a] ELSE NOBODY

\* A tap, also in a tab that has not noticed yet that another area is the current one. Its write is on its way. What somebody learns while an
\* account is signed in is theirs. The promises read mayGo and needsYes, and no rule does.
Learn(t) ==
  LET a == tabArea[t] IN
  /\ writing[t] = NoWrite /\ signIn[t] = NoSignIn
  /\ \E f \in Facts :
       /\ f \notin learned /\ \A u \in TABS : writing[u].fact # f /\ f \notin request[u].facts
       /\ \A x \in ACCOUNTS : f \notin account[x]
       /\ \A g \in 1..(f - 1) : g \in learned \/ \E u \in TABS : writing[u].fact = g
       /\ writing' = [writing EXCEPT ![t] =
            [fact |-> f, area |-> a, wasFree |-> owner[a] = NOBODY]]
       /\ (a = current /\ session[a] # NOBODY) => vouched[a]
       /\ mayGo' = [mayGo EXCEPT ![f] = WhoLearns(a)]
       /\ needsYes' = IF WhoLearns(a) = NOBODY THEN needsYes \cup {f} ELSE needsYes \ {f}
  /\ UNCHANGED <<browser, contents, tabArea, request, signIn, account, learned, old, signedOut, removal, counts, trust, oldTab>>

\* What a tab does that notices that the storage it opened is gone.
IsKept(t) == Has("a tab that stayed open during a loss writes nothing") => t \notin stale

\* The write reaches the disk, whatever happened meanwhile. A guest who taps while somebody signs in counts
\* as that somebody.
Write(t) ==
  /\ writing[t] # NoWrite /\ IsKept(t)
  /\ LET w == writing[t]
         place == PlaceOf(w.area) IN
     /\ facts' = IF place \in exists THEN [facts EXCEPT ![place] = @ \cup {w.fact}] ELSE facts
     /\ givenUp' = IF w.area \in removed /\ w.area # current THEN givenUp \cup {w.fact} ELSE givenUp
     /\ learned' = learned \cup {w.fact}
     /\ mayGo' = IF w.wasFree THEN [mayGo EXCEPT ![w.fact] = owner[w.area]] ELSE mayGo
  /\ writing' = [writing EXCEPT ![t] = NoWrite]
  /\ UNCHANGED <<browser, sent, tabArea, request, signIn, account, needsYes, old, signedOut, removed, counts, trust, oldTab>>

\* A tab whose area is no longer current loads the current one, and so does one that lost its storage. What that
\* one had not written is gone with it.
Load(t) ==
  /\ (tabArea[t] # current /\ writing[t] = NoWrite) \/ t \in stale
  /\ signIn[t] = NoSignIn
  /\ tabArea' = [tabArea EXCEPT ![t] = current]
  /\ writing' = [writing EXCEPT ![t] = NoWrite]
  /\ request' = [request EXCEPT ![t] = NoRequest]
  /\ stale' = stale \ {t}
  /\ UNCHANGED <<browser, contents, signIn, truth, signIns, crashes, lostKeys, trust, oldTab>>

Send(t) ==
  LET a == tabArea[t] IN
  /\ request[t] = NoRequest /\ a \in exists /\ session[a] # NOBODY /\ IsKept(t)
  /\ Has("what was learned while nobody was signed in is asked about") => vouched[a]
  /\ known' = [known EXCEPT ![a] = @ \cup facts[a]]
  /\ request' = [request EXCEPT ![t] = [who |-> session[a], area |-> a, facts |-> facts[a], asked |-> facts[a], isBack |-> FALSE]]
  /\ UNCHANGED <<browser, contents, tabArea, writing, signIn, truth, counts, vouched, offered, oldTab>>

Apply(t) ==
  LET r == request[t] IN
  /\ r # NoRequest /\ ~r.isBack
  /\ account' = [account EXCEPT ![r.who] = @ \cup r.facts]
  /\ request' = [request EXCEPT ![t] = [r EXCEPT !.facts = account'[r.who], !.isBack = TRUE]]
  /\ UNCHANGED <<browser, contents, tabArea, writing, signIn, learned, mayGo, needsYes, old, signedOut, removal, counts, trust, oldTab>>

\* After the sign-in that asked has ended, the answer is thrown away: mayNote in area-record.ts.
Receive(t) ==
  LET r == request[t]
      place == PlaceOf(r.area)
      isWanted == place \in exists
                     /\ (Has("an answer counts only while the sign-in that asked lasts")
                         => session[r.area] = r.who /\ vouched[r.area]) IN
  /\ r # NoRequest /\ r.isBack /\ IsKept(t)
  /\ facts' = IF isWanted THEN [facts EXCEPT ![place] = @ \cup r.facts] ELSE facts
  /\ sent' = IF isWanted THEN [sent EXCEPT ![place] = @ \cup r.facts] ELSE sent
  /\ known' = IF isWanted THEN [known EXCEPT ![place] = @ \cup r.facts] ELSE known
  /\ request' = [request EXCEPT ![t] = NoRequest]
  /\ UNCHANGED <<browser, tabArea, writing, signIn, truth, counts, vouched, offered, oldTab>>

----------------------------------------------------------------------------

\* The email code was right. Until the lock is free, other tabs may change the browser.
StartSignIn(t) ==
  /\ signIns < MAX_SIGN_INS /\ signIn[t] = NoSignIn
  /\ tabArea[t] = current /\ session[current] = NOBODY
  /\ \E x \in ACCOUNTS :
       signIn' = [signIn EXCEPT ![t] = [NoSignIn EXCEPT !.who = x, !.saw = owner[current]]]
  /\ signIns' = signIns + 1
  /\ UNCHANGED <<browser, contents, tabArea, writing, request, truth, crashes, lostKeys, stale, trust, oldTab>>

LockIsFree == \A t \in TABS : signIn[t].target = 0

\* Chooses the area of the account and writes the first half: its owner, before there is a session. The area of
\* nobody becomes theirs only when nobody else can have learned there. Otherwise it stays, unseen, until a Claim.
ChooseArea(t) ==
  LET x == signIn[t].who
      seen == IF Has("signing in reads the owner again under the lock") THEN owner[current] ELSE signIn[t].saw
      isFree == seen = NOBODY /\ (isFirst[current] \/ facts[current] = {}
                                  \/ ~Has("what nobody claimed is joined only after a yes"))
      mine == {a \in exists \ {current} : owner[a] = x /\ (Has("a removed area is never opened again") => a \notin removed)}
      stays == seen = x \/ (isFree /\ mine = {})
      target == IF stays THEN current ELSE IF mine # {} THEN CHOOSE a \in mine : TRUE ELSE made + 1
      isEmpty == stays => facts[current] = {} IN
  /\ x # NOBODY /\ LockIsFree /\ target \in Areas
  /\ signIn' = [signIn EXCEPT ![t].target = target, ![t].isNew = owner[target] # x /\ (isEmpty
                                                   \/ ~Has("what nobody claimed is joined only after a yes")
                                                   \/ ~Has("what was learned while nobody was signed in is asked about"))]
  /\ made' = IF target > made THEN target ELSE made
  /\ exists' = exists \cup {target}
  /\ IF Has("the owner is written before the session")
     THEN /\ owner' = [owner EXCEPT ![target] = x]
          /\ UNCHANGED <<session, current>>
     ELSE /\ session' = [session EXCEPT ![target] = x, ![current] = IF target = current THEN x ELSE NOBODY]
          /\ current' = target
          /\ UNCHANGED owner
  /\ UNCHANGED <<isFirst, contents, tabArea, writing, request, account, learned, mayGo, needsYes, old, signedOut, removal, counts, trust, oldTab>>

\* What nobody claimed in an area that is not the current one. An area with an owner holds nothing of the kind.
Unclaimed(a) == IF owner[a] = NOBODY THEN facts[a] ELSE {}

\* "Is this yours?" and a truthful yes, at any time while somebody is signed in. No answer changes nothing.
Claim(t) ==
  LET x == session[current] IN
  /\ tabArea[t] = current /\ x # NOBODY /\ vouched[current] /\ LockIsFree /\ IsKept(t)
  /\ \E a \in exists \ {current} :
       /\ offered[a] \in {NOBODY, x}
       /\ Unclaimed(a) # {} /\ \A f \in Unclaimed(a) : mayGo[f] \in {NOBODY, x}
       /\ facts' = [b \in Areas |->
            CASE b = current -> facts[b] \cup Unclaimed(a)
              [] b = a -> {}
              [] OTHER -> facts[b]]
       /\ mayGo' = [f \in Facts |-> IF f \in Unclaimed(a) THEN x ELSE mayGo[f]]
       /\ offered' = [offered EXCEPT ![a] = x]
  /\ UNCHANGED <<browser, sent, tabArea, writing, request, signIn, account, learned, needsYes, old, signedOut, removal, counts, vouched, known, oldTab>>

\* The second half: the session, and the pointer. The tab loads the area by itself.
FinishSignIn(t) ==
  LET x == signIn[t].who
      target == signIn[t].target IN
  /\ target # 0
  /\ IF Has("the owner is written before the session")
     THEN /\ session' = [session EXCEPT ![current] = NOBODY, ![target] = x]
          /\ current' = target
          /\ UNCHANGED <<owner>>
     ELSE /\ owner' = [owner EXCEPT ![target] = x]
          /\ UNCHANGED <<session, current>>
  /\ signIn' = [signIn EXCEPT ![t] = NoSignIn]
  /\ vouched' = [vouched EXCEPT ![current] = FALSE, ![target] = signIn[t].isNew]
  /\ UNCHANGED <<made, exists, isFirst, contents, tabArea, writing, request, truth, counts, known, offered, oldTab>>

\* Somebody signs out, or says that the progress of an ended session is not theirs.
\* The next person sees nothing of this one, and nothing of what somebody left unclaimed before.
SignOut(t) ==
  LET free == {a \in exists : owner[a] = NOBODY}
      next == IF free # {} /\ ~Has("signing out opens an empty area") THEN CHOOSE a \in free : TRUE ELSE made + 1 IN
  /\ tabArea[t] = current /\ LockIsFree /\ next \in Areas /\ IsKept(t)
  /\ session[current] # NOBODY \/ owner[current] # NOBODY
  /\ signedOut' = TRUE
  /\ old' = learned
  /\ session' = [session EXCEPT ![current] = NOBODY]
  /\ vouched' = [vouched EXCEPT ![current] = FALSE]
  /\ current' = next
  /\ made' = IF next > made THEN next ELSE made
  /\ exists' = exists \cup {next}
  /\ UNCHANGED <<owner, isFirst, contents, tabArea, writing, request, signIn, account, learned, mayGo, needsYes, removal, counts, known, offered, oldTab>>

\* A confirmed tap on "Remove progress from this device". Only while nobody is signed in and the area has an owner.
\* The old area goes later, because this tab still holds it.
Remove(t) ==
  LET a == current
      next == made + 1 IN
  /\ tabArea[t] = a /\ session[a] = NOBODY /\ LockIsFree /\ next \in Areas /\ IsKept(t)
  /\ Has("only an area with an owner can be removed") => owner[a] # NOBODY
  /\ Cardinality(removed) < MAX_REMOVALS
  /\ removed' = removed \cup {a}
  /\ givenUp' = givenUp \cup facts[a]
  /\ signedOut' = TRUE
  /\ old' = learned
  /\ current' = next
  /\ made' = next
  /\ exists' = exists \cup {next}
  /\ UNCHANGED <<owner, session, isFirst, contents, tabArea, writing, request, signIn, account, learned, mayGo, needsYes, counts, trust, oldTab>>

SessionEnds ==
  /\ session[current] # NOBODY /\ LockIsFree
  /\ session' = [session EXCEPT ![current] = NOBODY]
  /\ vouched' = [vouched EXCEPT ![current] = FALSE]
  /\ UNCHANGED <<current, made, exists, owner, isFirst, contents, tabArea, writing, request, signIn, truth, counts, known, offered, oldTab>>

----------------------------------------------------------------------------

\* What was learned here since the app last knew whose it was. A tap is noted at once, so none is on its way.
NewHere == facts[current] \ known[current]
MayAnswer(t) ==
  /\ tabArea[t] = current /\ session[current] # NOBODY /\ ~vouched[current] /\ LockIsFree /\ IsKept(t)
  /\ \A u \in TABS : writing[u] # NoWrite => writing[u].area # current

\* Nothing is new, so nobody is asked.
Look(t) ==
  /\ MayAnswer(t) /\ NewHere = {}
  /\ vouched' = [vouched EXCEPT ![current] = TRUE]
  /\ UNCHANGED <<browser, contents, tabArea, writing, request, signIn, truth, counts, known, offered, oldTab>>

\* A truthful yes.
SayYes(t) ==
  LET x == session[current] IN
  /\ MayAnswer(t) /\ NewHere # {} /\ \A f \in NewHere : mayGo[f] \in {NOBODY, x}
  /\ mayGo' = [f \in Facts |-> IF f \in NewHere THEN x ELSE mayGo[f]]
  /\ vouched' = [vouched EXCEPT ![current] = TRUE]
  /\ UNCHANGED <<browser, contents, tabArea, writing, request, signIn, account, learned, needsYes, old, signedOut, removal, counts, known, offered, oldTab>>

\* A truthful no: something of it is not theirs. The person gets a new area with what was known. Only what is new stays
\* behind, in an area of nobody. The code copies it there, and then gives the old area up.
SayNo(t) ==
  LET a == current
      x == session[a]
      next == made + 1 IN
  /\ MayAnswer(t) /\ NewHere # {} /\ next \in Areas /\ \A f \in NewHere : mayGo[f] # x
  /\ current' = next /\ made' = next /\ exists' = exists \cup {next}
  /\ owner' = [owner EXCEPT ![a] = NOBODY, ![next] = x]
  /\ session' = [session EXCEPT ![a] = NOBODY, ![next] = x]
  /\ facts' = [facts EXCEPT ![a] = NewHere, ![next] = known[a]]
  /\ known' = [known EXCEPT ![next] = known[a]]
  /\ vouched' = [vouched EXCEPT ![next] = TRUE]
  /\ sent' = [sent EXCEPT ![a] = {}]
  /\ UNCHANGED <<isFirst, offered, tabArea, writing, request, signIn, truth, counts, oldTab>>

\* A tab from before the areas knows only the first one, holds no lock on it, and writes back all that it remembers.
OldTabRemembers ==
  /\ MAX_OLD_WRITES > 0 /\ 1 \in exists /\ memory = {} /\ facts[1] # {}
  /\ memory' = facts[1]
  /\ UNCHANGED <<browser, contents, tabArea, writing, request, signIn, truth, counts, trust, oldWrites>>

OldTabWritesBack ==
  /\ oldWrites < MAX_OLD_WRITES /\ memory # {} /\ 1 \notin exists /\ LockIsFree
  /\ oldWrites' = oldWrites + 1
  /\ exists' = exists \cup {1}
  /\ facts' = [facts EXCEPT ![1] = memory]
  /\ UNCHANGED <<current, made, owner, session, isFirst, sent, tabArea, writing, request, signIn, truth, counts, trust, memory>>

Delete(a) ==
  /\ a \in exists /\ a # current /\ LockIsFree
  /\ Has("an area is deleted only when all of it was sent") => facts[a] \subseteq sent[a] \/ a \in removed
  /\ Has("an area is deleted only when no tab holds it") => \A t \in TABS : tabArea[t] # a
  /\ exists' = exists \ {a}
  /\ facts' = [facts EXCEPT ![a] = {}] /\ sent' = [sent EXCEPT ![a] = {}]
  /\ known' = [known EXCEPT ![a] = {}]
  /\ owner' = [owner EXCEPT ![a] = NOBODY]
  /\ offered' = [offered EXCEPT ![a] = IF owner[a] # NOBODY /\ Has("what may be of somebody is offered to nobody else")
                                             THEN owner[a] ELSE @]
  /\ removed' = removed \ {a}
  /\ UNCHANGED <<current, made, session, isFirst, tabArea, writing, request, signIn, account, learned, mayGo, needsYes, old, signedOut, givenUp, counts, vouched, oldTab>>

\* The tab is gone at any step, and opens again. What was not on disk yet does not count as learned.
Crash(t) ==
  /\ crashes < MAX_CRASHES
  /\ crashes' = crashes + 1
  /\ tabArea' = [tabArea EXCEPT ![t] = current]
  /\ writing' = [writing EXCEPT ![t] = NoWrite]
  /\ request' = [request EXCEPT ![t] = NoRequest]
  /\ signIn' = [signIn EXCEPT ![t] = NoSignIn]
  /\ stale' = stale \ {t}
  /\ UNCHANGED <<browser, contents, truth, signIns, lostKeys, trust, oldTab>>

\* The browser drops localStorage. Without a pointer the first area is the current one. The tabs stay open, and
\* remember their area and what they were about to write. A sign-in that was on its way begins again.
LoseKeys ==
  /\ lostKeys < MAX_LOST_KEYS
  /\ lostKeys' = lostKeys + 1
  /\ current' = 1
  /\ exists' = IF Has("after a loss the databases of later areas are looked for") THEN exists \cup {1} ELSE {1}
  /\ old' = {}
  /\ signedOut' = (facts[1] # {})
  /\ isFirst' = [isFirst EXCEPT ![1] = facts[1] = {}]
  /\ owner' = [a \in Areas |-> NOBODY]
  /\ session' = [a \in Areas |-> NOBODY]
  /\ facts' = [a \in Areas |-> IF a \in exists' THEN facts[a] ELSE {}]
  /\ sent' = [a \in Areas |-> {}]
  /\ stale' = TABS
  /\ signIn' = [t \in TABS |-> NoSignIn]
  /\ removed' = {}
  /\ vouched' = [a \in Areas |-> FALSE] /\ known' = [a \in Areas |-> {}] /\ offered' = [a \in Areas |-> NOBODY]
  /\ UNCHANGED <<made, tabArea, writing, request, account, learned, givenUp, mayGo, needsYes, signIns, crashes, oldTab>>

Next ==
  \/ \E t \in TABS :
       \/ Learn(t) \/ Write(t) \/ Load(t) \/ Send(t) \/ Apply(t) \/ Receive(t)
       \/ Look(t) \/ SayYes(t) \/ SayNo(t)
       \/ StartSignIn(t) \/ ChooseArea(t) \/ Claim(t) \/ FinishSignIn(t) \/ SignOut(t) \/ Remove(t) \/ Crash(t)
  \/ SessionEnds \/ OldTabRemembers \/ OldTabWritesBack
  \/ \E a \in Areas : Delete(a)
  \/ LoseKeys

Spec == Init /\ [][Next]_vars

----------------------------------------------------------------------------

TypeOK ==
  /\ current \in exists /\ exists \subseteq 1..made
  /\ \A a \in Areas : owner[a] \in Owners /\ session[a] \in Owners /\ facts[a] \subseteq Facts
  /\ \A f \in Facts : mayGo[f] \in Owners

OnlyTheirOwn == \A x \in ACCOUNTS : \A f \in account[x] : mayGo[f] = x

\* An area with an owner holds nothing of somebody else, also before anything is sent. What nobody knows whose it is
\* can be in it only until the owner has answered.
SeesOnlyTheirOwn ==
  \A a \in exists : owner[a] # NOBODY =>
    \A f \in facts[a] : mayGo[f] = owner[a] \/ (mayGo[f] = NOBODY /\ ~vouched[a])

\* Nobody is asked about the progress of somebody else. After a loss of localStorage the app cannot know it.
OnlyTheirOwnIsOffered ==
  \A a \in exists \ {current} : owner[a] = NOBODY /\ a \notin removed /\ lostKeys = 0 =>
    \A f \in facts[a] : mayGo[f] # NOBODY => offered[a] = mayGo[f]

\* Whoever is signed out after a sign-out sees only what was learned since.
StartsEmpty == owner[current] = NOBODY => facts[current] \cap old = {}

NothingIsLost ==
  \A f \in learned :
    \/ \E x \in ACCOUNTS : f \in account[x]
    \/ \E a \in exists : f \in facts[a]
    \/ f \in givenUp

\* Nobody can remove what a guest learned in an area of nobody. What was learned after a session had ended goes with the
\* rest, because the question before a removal says so.
OnlyTheirOwnIsGivenUp == \A f \in givenUp \cap learned : mayGo[f] # NOBODY \/ f \in needsYes

\* What is not in its account yet lies in the area of that account, or where somebody is asked: the next to sign in, or
\* the owner of the area.
AllGetsHome ==
  \A f \in learned :
    \/ mayGo[f] # NOBODY /\ f \in account[mayGo[f]]
    \/ \E a \in exists : f \in facts[a] /\ (owner[a] \in {mayGo[f], NOBODY} \/ mayGo[f] = NOBODY)
    \/ f \in givenUp

\* An answer means that the account holds what was sent.
AnswerMeansStored ==
  \A t \in TABS : request[t].isBack => request[t].asked \subseteq request[t].facts \cap account[request[t].who]

\* Must be broken by the full set of rules: what somebody learned after a session had ended joins after a yes.
NeverJoinsAfterYes == \A x \in ACCOUNTS : account[x] \cap needsYes = {}

\* Must be broken too: progress of two people in one browser reaches both accounts.
NeverBothServed == \E x \in ACCOUNTS : account[x] = {}
=============================================================================
