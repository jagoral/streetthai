---------------------------- MODULE AccountAreas ----------------------------
(*
  Several people can use one browser, and what one of them learned never reaches the account of another.

  Promise: what was learned while somebody was signed in reaches their account and no other one. What was learned while
  nobody was signed in, or in a tab from before the areas, belongs to nobody yet: it joins an account only after the
  person who signs in has said "yes, this is mine". After a no only what was new stays apart, for whoever learned it.
  Nothing that was learned is lost, unless somebody removed the progress of an account from this browser with a
  confirmed tap.

  Governing ADR:
    docs/adr/0008-better-auth-and-rxdb-sync.md, "Each owner has an area in the browser"

  Covered paths (correspondence targets):
    - apps/web/src/lib/area-owners.ts: ChooseArea and FinishSignIn = enterArea, SignOut = leaveArea and leaveEndedArea,
        Remove = removeLeftProgress
    - apps/web/src/sync/exchange.ts: Send, Apply and Receive. The model lets two tabs do it at once, which the lock there
        forbids. An answer that comes after the sign-in has ended is thrown away, as in the code.
    - apps/web/src/sync/own-progress.ts: Look = find, SayYes and SayNo = its answers. vouched is vouchedKey, known is
        what the kept record holds, and offered is offeredToKey (apps/web/src/lib/area.ts)
    - apps/web/src/sync/part-left-areas.ts: Part = partLeftAreas, and toPart is toPartKey. Split = the two new areas there and
        in partFrom of own-progress.ts. The code makes no area for the owner when their account holds all of it already.
        noRecord: an area with an owner, and with neither recordKey nor guestsFirstKey, or with onlyOwnerKey. With
        OLD_RELEASE = 1 a run also begins with such an area, and a note can fail when a session ends.
    - apps/web/src/lib/ended-area.ts: SessionEnds = endAndHide, which the exchange and the request about the Pass call.
        noteLast of own-progress.ts is the note there, and followEnd changes the pointer a moment later. While a payment is
        open it waits. RemoveHidden = remove of apps/web/src/sync/left-progress.ts.
    - apps/web/src/sync/delete-old-areas.ts: Delete = deleteOldAreas. The code keeps a hidden area until somebody removes it, and one with a told day, which no account holds, until its owner is back.
    - apps/web/src/sync/area-hold.ts: tabArea, as other tabs see it
    - apps/web/src/features/account/claim-dialog.tsx: SayYes and Claim are the tap in ConfirmSheet. The yes before it writes
        nothing, so a stop between the two is a stop before the step. An answer that is refused, because another tab has
        learned something since the question, changes nothing either.
    - apps/web/src/sync/unclaimed.ts: Claim = the yes of findUnclaimed. The code names the account in offeredToKey with the
        first write, so a stop inside the step asks only the same person again.
        The area stays there without its facts, and Delete asks again whether all of it was sent. In the code the
        facts stay in it with a mark, and deleteOldAreas asks whether anything is new since the yes.
    - packages/db/lib/delete-db.ts, emptyDb: the first area is emptied and its database stays, because a tab from before
        the areas is in it without a lock. OldTabRemembers and OldTabWritesBack are such a tab: it keeps in its memory
        what the first area held, and can write it back after the area was emptied.

  Last confirmed sync commit:
    580f4800e, for the functions above

  Bounds: two tabs, two accounts, four areas, one crash, one loss of localStorage and one removal. AccountAreas.cfg
  allows two facts and two sign-ins; tools/tla/rule-proofs.ts adds one fact with three sign-ins, and, for
  `bun run verify:sync-wide`, two facts with three sign-ins and no removal, in four parts that together are the whole (GUEST_LEARNS). One more run lets an old tab write once, and one
  begins with the area of an earlier release that kept no record, both without a crash or a loss.

  Rules: WITHOUT takes rules out. AccountAreas.cfg takes none. tools/tla/check-rules.ts takes out one after
  the other and demands that the model then breaks the promise that the rule keeps.

  Assumptions & exclusions:
    - A fact is anything that travels: a phrase heard, a day, a save. How two of them join: SavedSync.tla and
      the property tests of packages/progress.
    - A fact counts as learned once its write is on disk.
    - Nobody learns in the current area between a sign-in and the answer, because the question has no Close. When its
      code does not load, somebody can, and that then goes with the answer about the rest. On the page of the Pass the
      question waits, and nobody learns there.
    - The question is answered truthfully.
    - A tab can stay open during a loss. It is in stale until it loads anew, and writes nothing: check, whileKept
      and followArea in apps/web/src/lib/area.ts. A write to the database that had begun before the loss still
      lands there. The model lets it land before the loss instead.
    - Signing in holds one lock, so two sign-ins never interleave. All else runs beside it.
    - Moving the facts of a "yes" is one step here. The code copies them before it clears them. After a crash in
      between a copy is left, and the question comes once more.
    - The browser drops localStorage as a whole: the pointer, the owners and the sessions, but not the databases. The
      app finds the databases of later areas by their names, and marks them as areas of nobody: findLaterAreas in
      apps/web/src/sync/later-areas.ts. A browser that cannot list its databases does not find them; the model has
      only browsers that can. What localStorage alone held is gone. The model keeps it, because more facts can only do
      more harm.
    - Whoever learns before the device hears that the session has ended learns for its owner. The model ends a session
      on the device and on the server at once, so it does not show that moment. ADR-0008 states it.
    - The server knows who asks: a token of one account never writes into another one.
*)

EXTENDS Integers, FiniteSets, TLC

CONSTANTS TABS, ACCOUNTS, NOBODY, MAX_FACTS, MAX_AREAS, MAX_SIGN_INS, MAX_CRASHES, MAX_LOST_KEYS, MAX_REMOVALS, MAX_OLD_WRITES, OLD_RELEASE, GUEST_LEARNS, WITHOUT

Rules == {
  "each area has its own names",
  "the owner is written before the session",
  "signing in reads the owner again under the lock",
  "signing out opens an empty area",
  "a tab that stayed open during a loss writes nothing",
  "after a loss the databases of later areas are looked for",
  "an area is deleted only when all of it was sent",
  "an area is deleted only when no tab holds it",
  "only an area with an owner can be removed",
  "a removed area is never opened again",
  "what was learned while nobody was signed in is asked about",
  "what may be of somebody is offered to nobody else",
  "an answer counts only while the sign-in that asked lasts",
  "an area that was left after a session had ended is looked into",
  "what the owner had learned is noted when their session ends",
  "an area of which something could not be noted is offered only to its owner",
  "what an account has learned is hidden once its session has ended"
}
ASSUME WITHOUT \subseteq Rules
Has(rule) == rule \notin WITHOUT

Alike == Permutations(TABS) \cup Permutations(ACCOUNTS)
Facts == 1..MAX_FACTS
Areas == 1..MAX_AREAS
Owners == ACCOUNTS \cup {NOBODY}
NoRequest == [who |-> NOBODY, area |-> 0, facts |-> {}, asked |-> {}, isBack |-> FALSE]
NoWrite == [fact |-> 0, area |-> 0]
NoSignIn == [who |-> NOBODY, saw |-> NOBODY, target |-> 0, isNew |-> FALSE]

VARIABLES
  current,   \* the pointer: the area that the browser uses
  made,      \* how many areas were ever made; their names are never used again
  exists,    \* the areas that are there
  owner,     \* per area: its owner in localStorage
  session,   \* per area: the account that is signed in there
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
  denied,    \* per fact: the accounts that said that it is not theirs. The next answers are truthful too
  ofGuests,  \* those of them that lay in an area of nobody; no rule reads it
  stale,     \* the tabs that stayed open while localStorage was lost
  signIns, crashes, lostKeys,
  vouched,   \* per area: the app knows that everything in it is of whoever is signed in there
  known,     \* per area: what was noted while that was so
  offered,   \* per area without an owner: the only account that is asked about it, or NOBODY for everybody
  memory,    \* what a tab from before the areas remembers of the first one
  oldWrites, \* how often that tab wrote it back
  noRecord,  \* the areas of an owner from a release that did not note what they had learned
  toPart,    \* the areas that somebody left while the app did not know who had learned there last
  late       \* the facts that a tab wrote into an area after it was left; no rule reads it

browser == <<current, made, exists, owner, session>>
contents == <<facts, sent>>
removal == <<removed, givenUp, ofGuests, denied>>
truth == <<account, learned, mayGo, needsYes, old, removal>>
counts == <<signIns, crashes, lostKeys, stale>>
trust == <<vouched, known, offered>>
oldTab == <<memory, oldWrites>>
parting == <<toPart, late, noRecord>>
vars == <<browser, contents, tabArea, writing, request, signIn, truth, counts, trust, oldTab, parting>>

\* Where a tab writes. Without names of their own all areas share one place.
PlaceOf(a) == IF Has("each area has its own names") THEN a ELSE current

Init ==
  /\ current = 1 /\ made = 1 /\ exists = {1}
  /\ session = [a \in Areas |-> NOBODY]
  /\ sent = [a \in Areas |-> {}]
  /\ tabArea = [t \in TABS |-> 1]
  /\ writing = [t \in TABS |-> NoWrite]
  /\ request = [t \in TABS |-> NoRequest]
  /\ signIn = [t \in TABS |-> NoSignIn]
  /\ account = [x \in ACCOUNTS |-> {}]
  /\ \/ /\ OLD_RELEASE = 0
        /\ owner = [a \in Areas |-> NOBODY] /\ facts = [a \in Areas |-> {}]
        /\ learned = {} /\ mayGo = [f \in Facts |-> NOBODY] /\ noRecord = {}
     \/ /\ OLD_RELEASE = 1
        /\ \E x \in ACCOUNTS :
             /\ owner = [a \in Areas |-> IF a = 1 THEN x ELSE NOBODY]
             /\ mayGo = [f \in Facts |-> IF f = 1 THEN x ELSE NOBODY]
        /\ facts = [a \in Areas |-> IF a = 1 THEN {1} ELSE {}]
        /\ learned = {1} /\ noRecord = {1}
  /\ needsYes = {} /\ old = {}
  /\ removed = {} /\ givenUp = {} /\ ofGuests = {} /\ denied = [f \in Facts |-> {}]
  /\ signIns = 0 /\ crashes = 0 /\ lostKeys = 0 /\ stale = {}
  /\ vouched = [a \in Areas |-> FALSE] /\ known = [a \in Areas |-> {}] /\ offered = [a \in Areas |-> NOBODY]
  /\ memory = {} /\ oldWrites = 0
  /\ toPart = {} /\ late = {}

----------------------------------------------------------------------------

\* Without a session nobody knows who it is, also while somebody signs in.
WhoLearns(a) == session[a]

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
            [fact |-> f, area |-> a]]
       /\ (a = current /\ session[a] # NOBODY) => vouched[a]
       /\ mayGo' = [mayGo EXCEPT ![f] = WhoLearns(a)]
       /\ needsYes' = IF WhoLearns(a) = NOBODY THEN needsYes \cup {f} ELSE needsYes \ {f}
  /\ UNCHANGED <<browser, contents, tabArea, request, signIn, account, learned, old, removal, counts, trust, oldTab, parting>>

\* What a tab does that notices that the storage it opened is gone.
IsKept(t) == Has("a tab that stayed open during a loss writes nothing") => t \notin stale

\* Each fact reaches the disk once, and a guest has learned it or somebody who is signed in. So the runs with all sets of
\* facts in GUEST_LEARNS together check everything that one run without this split does. {0} means no split.
IsInThisPart(f) == 0 \in GUEST_LEARNS \/ ((f \in GUEST_LEARNS) <=> (f \in needsYes))

\* The write reaches the disk, whatever happened meanwhile.
Write(t) ==
  /\ writing[t] # NoWrite /\ IsKept(t) /\ IsInThisPart(writing[t].fact)
  /\ LET w == writing[t]
         place == PlaceOf(w.area) IN
     /\ facts' = IF place \in exists THEN [facts EXCEPT ![place] = @ \cup {w.fact}] ELSE facts
     /\ givenUp' = IF w.area \in removed /\ w.area # current THEN givenUp \cup {w.fact} ELSE givenUp
     /\ learned' = learned \cup {w.fact}
  /\ writing' = [writing EXCEPT ![t] = NoWrite]
  /\ late' = IF writing[t].area # current THEN late \cup {writing[t].fact} ELSE late
  /\ UNCHANGED <<browser, sent, tabArea, request, signIn, account, mayGo, needsYes, old, removed, ofGuests, denied, counts, trust, oldTab, toPart, noRecord>>

\* A tab whose area is no longer current loads the current one, and so does one that lost its storage. What that
\* one had not written is gone with it.
Load(t) ==
  /\ (tabArea[t] # current /\ writing[t] = NoWrite) \/ t \in stale
  /\ signIn[t] = NoSignIn
  /\ tabArea' = [tabArea EXCEPT ![t] = current]
  /\ writing' = [writing EXCEPT ![t] = NoWrite]
  /\ request' = [request EXCEPT ![t] = NoRequest]
  /\ stale' = stale \ {t}
  /\ UNCHANGED <<browser, contents, signIn, truth, signIns, crashes, lostKeys, trust, oldTab, parting>>

Send(t) ==
  LET a == tabArea[t] IN
  /\ request[t] = NoRequest /\ a \in exists /\ session[a] # NOBODY /\ IsKept(t)
  /\ Has("what was learned while nobody was signed in is asked about") => vouched[a]
  /\ known' = [known EXCEPT ![a] = @ \cup facts[a]]
  /\ request' = [request EXCEPT ![t] = [who |-> session[a], area |-> a, facts |-> facts[a], asked |-> facts[a], isBack |-> FALSE]]
  /\ UNCHANGED <<browser, contents, tabArea, writing, signIn, truth, counts, vouched, offered, oldTab, parting>>

Apply(t) ==
  LET r == request[t] IN
  /\ r # NoRequest /\ ~r.isBack
  /\ account' = [account EXCEPT ![r.who] = @ \cup r.facts]
  /\ request' = [request EXCEPT ![t] = [r EXCEPT !.facts = account'[r.who], !.isBack = TRUE]]
  /\ UNCHANGED <<browser, contents, tabArea, writing, signIn, learned, mayGo, needsYes, old, removal, counts, trust, oldTab, parting>>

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
  /\ UNCHANGED <<browser, tabArea, writing, signIn, truth, counts, vouched, offered, oldTab, parting>>

----------------------------------------------------------------------------

\* The email code was right. Until the lock is free, other tabs may change the browser.
StartSignIn(t) ==
  /\ signIns < MAX_SIGN_INS /\ signIn[t] = NoSignIn
  /\ tabArea[t] = current /\ session[current] = NOBODY
  /\ \E x \in ACCOUNTS :
       signIn' = [signIn EXCEPT ![t] = [NoSignIn EXCEPT !.who = x, !.saw = owner[current]]]
  /\ signIns' = signIns + 1
  /\ UNCHANGED <<browser, contents, tabArea, writing, request, truth, crashes, lostKeys, stale, trust, oldTab, parting>>

LockIsFree == \A t \in TABS : signIn[t].target = 0

\* Chooses the area of the account and writes the first half: its owner, before there is a session. The current area
\* becomes theirs when it has no owner and they have none. What was learned in it before is asked about: Look and SayNo.
\* Only of an area that was just made the app knows that nobody has learned there.
ChooseArea(t) ==
  LET x == signIn[t].who
      seen == IF Has("signing in reads the owner again under the lock") THEN owner[current] ELSE signIn[t].saw
      mine == {a \in exists \ {current} : owner[a] = x /\ (Has("a removed area is never opened again") => a \notin removed)}
      stays == seen = x \/ (seen = NOBODY /\ mine = {})
      target == IF stays THEN current ELSE IF mine # {} THEN CHOOSE a \in mine : TRUE ELSE made + 1 IN
  /\ x # NOBODY /\ LockIsFree /\ target \in Areas
  /\ signIn' = [signIn EXCEPT ![t].target = target, ![t].isNew = target > made]
  /\ made' = IF target > made THEN target ELSE made
  /\ exists' = exists \cup {target}
  /\ IF Has("the owner is written before the session")
     THEN /\ owner' = [owner EXCEPT ![target] = x]
          /\ UNCHANGED <<session, current>>
     ELSE /\ session' = [session EXCEPT ![target] = x, ![current] = IF target = current THEN x ELSE NOBODY]
          /\ current' = target
          /\ UNCHANGED owner
  /\ UNCHANGED <<contents, tabArea, writing, request, account, learned, mayGo, needsYes, old, removal, counts, trust, oldTab, parting>>

\* What nobody claimed in an area that is not the current one. An area with an owner holds nothing of the kind.
Unclaimed(a) == IF owner[a] = NOBODY THEN facts[a] ELSE {}

\* "Is this yours?" and a truthful yes, at any time while somebody is signed in. No answer changes nothing.
Claim(t) ==
  LET x == session[current] IN
  /\ tabArea[t] = current /\ x # NOBODY /\ vouched[current] /\ LockIsFree /\ IsKept(t)
  /\ \E a \in exists \ {current} :
       /\ offered[a] \in {NOBODY, x}
       /\ Unclaimed(a) # {} /\ \A f \in Unclaimed(a) : mayGo[f] \in {NOBODY, x} /\ x \notin denied[f]
       /\ facts' = [b \in Areas |->
            CASE b = current -> facts[b] \cup Unclaimed(a)
              [] b = a -> {}
              [] OTHER -> facts[b]]
       /\ mayGo' = [f \in Facts |-> IF f \in Unclaimed(a) THEN x ELSE mayGo[f]]
       /\ offered' = [offered EXCEPT ![a] = x]
  /\ UNCHANGED <<browser, sent, tabArea, writing, request, signIn, account, learned, needsYes, old, removal, counts, vouched, known, oldTab, parting>>

\* A tap is noted in the moment that it is made, so none is on its way when a session ends. Nothing is known of a tab that
\* stayed open during a loss.
NoneIsOnItsWay == \A u \in TABS \ stale : writing[u] # NoWrite => writing[u].area # current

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
  /\ vouched' = [vouched EXCEPT ![current] = FALSE,
                                ![target] = signIn[t].isNew \/ (target = current /\ session[current] = x /\ vouched[current])]
  /\ vouched[current] => NoneIsOnItsWay
  /\ known' = IF vouched[current] THEN [known EXCEPT ![current] = facts[current]] ELSE known
  /\ toPart' = (toPart \cup (IF /\ target # current /\ owner[current] # NOBODY /\ ~vouched[current]
                                /\ Has("an area that was left after a session had ended is looked into")
                             THEN {current} ELSE {})) \ {target}
  /\ UNCHANGED <<made, exists, contents, tabArea, writing, request, truth, counts, offered, oldTab, late, noRecord>>

\* Somebody signs out, or says that the progress of an ended session is not theirs.
\* The next person sees nothing of this one, and nothing of what somebody left unclaimed before.
SignOut(t) ==
  LET free == {a \in exists : owner[a] = NOBODY}
      next == IF free # {} /\ ~Has("signing out opens an empty area") THEN CHOOSE a \in free : TRUE ELSE made + 1 IN
  /\ tabArea[t] = current /\ LockIsFree /\ next \in Areas /\ IsKept(t)
  /\ session[current] # NOBODY \/ owner[current] # NOBODY
  /\ old' = learned
  /\ session' = [session EXCEPT ![current] = NOBODY]
  /\ vouched' = [vouched EXCEPT ![current] = FALSE]
  /\ current' = next
  /\ made' = IF next > made THEN next ELSE made
  /\ exists' = exists \cup {next}
  /\ NoneIsOnItsWay
  /\ known' = IF vouched[current] THEN [known EXCEPT ![current] = facts[current]] ELSE known
  /\ toPart' = IF ~vouched[current] /\ Has("an area that was left after a session had ended is looked into")
               THEN toPart \cup {current} ELSE toPart
  /\ UNCHANGED <<owner, contents, tabArea, writing, request, signIn, account, learned, mayGo, needsYes, removal, counts, offered, oldTab, late, noRecord>>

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
  /\ ofGuests' = IF owner[a] = NOBODY THEN ofGuests \cup facts[a] ELSE ofGuests
  /\ old' = learned
  /\ current' = next
  /\ made' = next
  /\ exists' = exists \cup {next}
  /\ UNCHANGED <<owner, session, contents, tabArea, writing, request, signIn, account, learned, mayGo, needsYes, denied, counts, trust, oldTab, parting>>

\* The same tap for an area that was hidden after its session had ended. Nothing is opened, because an empty area is the
\* current one already. The model offers it for each area of an account that is not in sight, which is more than the app does.
RemoveHidden(t) ==
  /\ tabArea[t] = current /\ session[current] = NOBODY /\ LockIsFree /\ IsKept(t)
  /\ Cardinality(removed) < MAX_REMOVALS
  /\ \E a \in exists \ ({current} \cup removed) :
       /\ owner[a] # NOBODY
       /\ removed' = removed \cup {a}
       /\ givenUp' = givenUp \cup facts[a]
  /\ UNCHANGED <<browser, contents, tabArea, writing, request, signIn, account, learned, mayGo, needsYes, old, ofGuests, denied, counts, trust, oldTab, parting>>

\* The server has said that it does not know the session. The app hides what its owner has learned in a new, empty area:
\* endAndHide. While a payment is open that waits; the model has no payments.
SessionEnds ==
  LET hides == Has("what an account has learned is hidden once its session has ended")
      next == made + 1 IN
  /\ session[current] # NOBODY /\ LockIsFree
  /\ hides => next \in Areas
  /\ current' = IF hides THEN next ELSE current
  /\ made' = IF hides THEN next ELSE made
  /\ exists' = IF hides THEN exists \cup {next} ELSE exists
  /\ old' = IF hides THEN learned ELSE old
  /\ toPart' = IF hides /\ Has("an area that was left after a session had ended is looked into")
               THEN toPart \cup {current} ELSE toPart
  /\ session' = [session EXCEPT ![current] = NOBODY]
  /\ vouched' = [vouched EXCEPT ![current] = FALSE]
  /\ NoneIsOnItsWay
  /\ \/ /\ known' = IF vouched[current] /\ Has("what the owner had learned is noted when their session ends")
                    THEN [known EXCEPT ![current] = facts[current]] ELSE known
        /\ UNCHANGED noRecord
     \/ /\ OLD_RELEASE = 1 /\ vouched[current]
        /\ noRecord' = noRecord \cup {current}
        /\ UNCHANGED known
  /\ UNCHANGED <<owner, contents, tabArea, writing, request, signIn, account, learned, mayGo, needsYes, removal, counts, offered, oldTab, late>>

----------------------------------------------------------------------------

\* What was learned here since the app last knew whose it was. A tap is noted at once, so none is on its way. Nothing is
\* known of a tab that stayed open during a loss.
NewHere == facts[current] \ known[current]
MayAnswer(t) ==
  /\ tabArea[t] = current /\ session[current] # NOBODY /\ ~vouched[current] /\ LockIsFree /\ IsKept(t)
  /\ NoneIsOnItsWay

\* Nothing is new, so nobody is asked.
Look(t) ==
  /\ MayAnswer(t) /\ NewHere = {}
  /\ vouched' = [vouched EXCEPT ![current] = TRUE]
  /\ noRecord' = noRecord \ {current}
  /\ UNCHANGED <<browser, contents, tabArea, writing, request, signIn, truth, counts, known, offered, oldTab, toPart, late>>

\* A truthful yes.
SayYes(t) ==
  LET x == session[current] IN
  /\ MayAnswer(t) /\ NewHere # {} /\ \A f \in NewHere : mayGo[f] \in {NOBODY, x} /\ x \notin denied[f]
  /\ mayGo' = [f \in Facts |-> IF f \in NewHere THEN x ELSE mayGo[f]]
  /\ vouched' = [vouched EXCEPT ![current] = TRUE]
  /\ known' = [known EXCEPT ![current] = facts[current]]
  /\ noRecord' = noRecord \ {current}
  /\ UNCHANGED <<browser, contents, tabArea, writing, request, signIn, account, learned, needsYes, old, removal, counts, offered, oldTab, toPart, late>>

\* What was known goes into a new area of its owner, and what is new into another one, of nobody. The old area holds nothing
\* any more, and whatever a tab still writes there is offered only to that owner: giveUp.
Split(a, x) ==
  LET theirs == made + 1
      rest == made + 2 IN
  /\ rest \in Areas
  /\ made' = rest /\ exists' = exists \cup {theirs, rest}
  /\ owner' = [owner EXCEPT ![a] = NOBODY, ![theirs] = x]
  /\ facts' = [facts EXCEPT ![a] = {}, ![theirs] = known[a], ![rest] = facts[a] \ known[a]]
  /\ known' = [known EXCEPT ![a] = {}, ![theirs] = known[a]]
  /\ sent' = [sent EXCEPT ![a] = {}]
  /\ offered' = [offered EXCEPT ![a] = x]

\* A truthful no: something of it is not theirs. The person gets a new area with what was known. Only what is new stays
\* behind, in an area of nobody. The code copies it there, and then gives the old area up. It is one step here,
\* because the new areas are marked as removed until the pointer changes: partFrom.
SayNo(t) ==
  LET a == current
      x == session[a]
      theirs == made + 1 IN
  /\ MayAnswer(t) /\ NewHere # {} /\ \A f \in NewHere : mayGo[f] # x
  /\ IF known[a] # {} THEN Split(a, x)
     ELSE /\ theirs \in Areas /\ made' = theirs /\ exists' = exists \cup {theirs}
          /\ owner' = [owner EXCEPT ![a] = NOBODY, ![theirs] = x]
          /\ UNCHANGED <<contents, known, offered>>
  /\ denied' = [f \in Facts |-> IF f \in NewHere /\ mayGo[f] = NOBODY THEN denied[f] \cup {x} ELSE denied[f]]
  /\ current' = theirs
  /\ session' = [session EXCEPT ![a] = NOBODY, ![theirs] = x]
  /\ vouched' = [vouched EXCEPT ![theirs] = TRUE]
  /\ noRecord' = noRecord \ {a}
  /\ UNCHANGED <<tabArea, writing, request, signIn, account, learned, mayGo, needsYes, old, removed, givenUp, ofGuests, counts, oldTab, toPart, late>>

\* Somebody is signed in, and an area of somebody else was left after its session had ended. What is new in it goes into
\* an area of nobody, and what was known stays with its owner: partLeftAreas. As in SayNo, it is one step.
Part(t) ==
  /\ tabArea[t] = current /\ session[current] # NOBODY /\ vouched[current] /\ LockIsFree /\ IsKept(t)
  /\ \E a \in (toPart \cap exists) \ (removed \cup {current}) :
       /\ owner[a] # NOBODY
       /\ toPart' = toPart \ {a}
       /\ IF facts[a] \ known[a] = {} THEN UNCHANGED <<browser, contents, known, offered>>
          ELSE IF a \in noRecord /\ Has("an area of which something could not be noted is offered only to its owner")
               THEN UNCHANGED <<browser, contents, known, offered>>
          ELSE IF known[a] = {} THEN owner' = [owner EXCEPT ![a] = NOBODY]
                                     /\ UNCHANGED <<current, made, exists, session, contents, known, offered>>
          ELSE Split(a, owner[a]) /\ UNCHANGED <<current, session>>
  /\ UNCHANGED <<tabArea, writing, request, signIn, truth, counts, vouched, oldTab, late, noRecord>>

\* A tab from before the areas knows only the first one, holds no lock on it, and writes back all that it remembers.
OldTabRemembers ==
  /\ MAX_OLD_WRITES > 0 /\ 1 \in exists /\ memory = {} /\ facts[1] # {}
  /\ memory' = facts[1]
  /\ UNCHANGED <<browser, contents, tabArea, writing, request, signIn, truth, counts, trust, oldWrites, parting>>

OldTabWritesBack ==
  /\ oldWrites < MAX_OLD_WRITES /\ memory # {} /\ 1 \notin exists /\ LockIsFree
  /\ oldWrites' = oldWrites + 1
  /\ exists' = exists \cup {1}
  /\ facts' = [facts EXCEPT ![1] = memory]
  /\ UNCHANGED <<current, made, owner, session, sent, tabArea, writing, request, signIn, truth, counts, trust, memory, parting>>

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
  /\ toPart' = toPart \ {a} /\ noRecord' = noRecord \ {a}
  /\ UNCHANGED <<current, made, session, tabArea, writing, request, signIn, account, learned, mayGo, needsYes, old, givenUp, ofGuests, denied, counts, vouched, oldTab, late>>

\* The tab is gone at any step, and opens again. What was not on disk yet does not count as learned.
Crash(t) ==
  /\ crashes < MAX_CRASHES
  /\ crashes' = crashes + 1
  /\ tabArea' = [tabArea EXCEPT ![t] = current]
  /\ writing' = [writing EXCEPT ![t] = NoWrite]
  /\ request' = [request EXCEPT ![t] = NoRequest]
  /\ signIn' = [signIn EXCEPT ![t] = NoSignIn]
  /\ stale' = stale \ {t}
  /\ UNCHANGED <<browser, contents, truth, signIns, lostKeys, trust, oldTab, parting>>

\* The browser drops localStorage. Without a pointer the first area is the current one. The tabs stay open, and
\* remember their area and what they were about to write. A sign-in that was on its way begins again.
LoseKeys ==
  /\ lostKeys < MAX_LOST_KEYS
  /\ lostKeys' = lostKeys + 1
  /\ current' = 1
  /\ exists' = IF Has("after a loss the databases of later areas are looked for") THEN exists \cup {1} ELSE {1}
  /\ old' = {}
  /\ owner' = [a \in Areas |-> NOBODY]
  /\ session' = [a \in Areas |-> NOBODY]
  /\ facts' = [a \in Areas |-> IF a \in exists' THEN facts[a] ELSE {}]
  /\ sent' = [a \in Areas |-> {}]
  /\ stale' = TABS
  /\ signIn' = [t \in TABS |-> NoSignIn]
  /\ removed' = {}
  /\ vouched' = [a \in Areas |-> FALSE] /\ known' = [a \in Areas |-> {}] /\ offered' = [a \in Areas |-> NOBODY]
  /\ toPart' = {} /\ noRecord' = {}
  /\ UNCHANGED <<made, tabArea, writing, request, account, learned, givenUp, ofGuests, denied, mayGo, needsYes, signIns, crashes, oldTab, late>>

Next ==
  \/ \E t \in TABS :
       \/ Learn(t) \/ Write(t) \/ Load(t) \/ Send(t) \/ Apply(t) \/ Receive(t)
       \/ Look(t) \/ SayYes(t) \/ SayNo(t) \/ Part(t)
       \/ StartSignIn(t) \/ ChooseArea(t) \/ Claim(t) \/ FinishSignIn(t) \/ SignOut(t) \/ Remove(t) \/ RemoveHidden(t) \/ Crash(t)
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
\* can be in it only until the owner has answered. After a loss of localStorage that is everything that is left: whoever
\* opens the app sees it, also without a sign-in, because nothing says any more whose it is.
SeesOnlyTheirOwn ==
  \A a \in exists : owner[a] # NOBODY =>
    \A f \in facts[a] : mayGo[f] = owner[a] \/ (~vouched[a] /\ (mayGo[f] = NOBODY \/ lostKeys > 0))

\* Nobody is asked about the progress of somebody else. After a loss of localStorage the app cannot know it. Named exception:
\* a tab from before the areas in which two people had learned remembers both, and writes both back.
IsMixed == \E f, g \in memory : mayGo[f] # mayGo[g]
OnlyTheirOwnIsOffered ==
  \A a \in exists \ {current} : owner[a] = NOBODY /\ a \notin removed /\ lostKeys = 0 /\ ~(a = 1 /\ IsMixed) =>
    \A f \in facts[a] : mayGo[f] # NOBODY => offered[a] = mayGo[f]

\* Whoever is signed out after a sign-out sees only what was learned since.
StartsEmpty == owner[current] = NOBODY => facts[current] \cap old = {}

\* Without a sign-in nobody sees what an account is known to have learned. An area from a release that did not hide it, and
\* kept no record, still shows it.
HiddenWithoutSignIn == session[current] = NOBODY => known[current] = {}

NothingIsLost ==
  \A f \in learned :
    \/ \E x \in ACCOUNTS : f \in account[x]
    \/ \E a \in exists : f \in facts[a]
    \/ f \in givenUp

\* Nobody can remove what a guest learned in an area of nobody. What was learned after a session had ended goes with the
\* rest, because the question before a removal says so.
OnlyTheirOwnIsGivenUp == ofGuests = {}

\* What is not in its account yet lies in the area of that account, or where whoever learned it is asked: in the current
\* area, in one of nobody, or in one that is looked into at the next sign-in. Where a release kept no record, only the owner is asked. After a loss of localStorage an owner can be
\* asked about phrases of somebody else too. Named exception: what a tab writes into an area after it was left there.
AllGetsHome ==
  \A f \in learned :
    \/ mayGo[f] # NOBODY /\ f \in account[mayGo[f]]
    \/ \E a \in exists : f \in facts[a] /\ (\/ owner[a] \in {mayGo[f], NOBODY}
                                            \/ mayGo[f] = NOBODY /\ (a = current \/ a \in toPart \/ f \in late)
                                            \/ mayGo[f] = NOBODY /\ a \in noRecord
                                            \/ lostKeys > 0 /\ ~vouched[a] /\ f \notin known[a])
    \/ f \in givenUp

\* An answer means that the account holds what was sent.
AnswerMeansStored ==
  \A t \in TABS : request[t].isBack => request[t].asked \subseteq request[t].facts \cap account[request[t].who]

\* Must be broken by the full set of rules: what somebody learned after a session had ended joins after a yes.
NeverJoinsAfterYes == \A x \in ACCOUNTS : account[x] \cap needsYes = {}

\* Must be broken too: progress of two people in one browser reaches both accounts.
NeverBothServed == \E x \in ACCOUNTS : account[x] = {}
=============================================================================
