----------------------------- MODULE SavedSync -----------------------------
(*
  A saved phrase is the same on every device of one account, and none is lost.

  Promise: once every device has exchanged with the account, the phrase is saved exactly when somebody
  saved it and nobody who saw that save removed it. A removal never ends a save that its device did not
  show, and something that is merely missing on a device ends nothing.

  Governing ADR:
    docs/adr/0008-better-auth-and-rxdb-sync.md, "Progress follows the account"

  Covered paths (correspondence targets):
    - packages/progress/lib/saves.ts
        Settled, AddsSave = settleSaves
        Receive  = settleSaves, then receiveSaves, written as one record
        Put      = toShow
        Mark     = markShown
        Apply    = joinSaves
    packages/progress/tests/sync.verify.test.ts walks these steps on the functions.
    - apps/web/src/sync/area-record.ts
        note     = the tap that waits, then Send
        receive  = the tap that waits, then Receive, Put and Mark, all in one turn of the lock that taps take
    apps/web/tests/saved-walks.ts walks two devices on the real Memory Bank.
    - apps/web/src/sync/exchange.ts
        Send, Apply, Receive = one round of createExchange. Its lock keeps "request[d] = Nothing" over all tabs.
        Crash = a request or an answer that is lost, given up, or met by a fault
    apps/web/tests/exchange-walks.ts walks two devices with two tabs each, with these faults and with requests
    that reach the account late, which this model does not know. Nothing calls exchange.ts while
    apps/web/src/lib/area-switch.ts is off.

  Last confirmed sync commit:
    the change that adds apps/web/src/sync/exchange.ts

  Bounds: one phrase, because no step reads or writes another one, and two devices. SavedSync.cfg allows
  two saves and one crash; tools/tla/rule-proofs.ts adds a lost database, and, for
  `bun run verify:sync-wide`, a lost record and three saves. Three are needed: an Undo on both devices is a third save.

  Rules: WITHOUT takes rules out. SavedSync.cfg takes none. tools/tla/check-rules.ts takes out one after the
  other and demands that the model then breaks the promise that the rule keeps.

  Assumptions & exclusions:
    - One write of the Memory Bank and one of the record are each one indivisible step.
    - Undo puts back the old time, so a time does not tell two saves apart. "nr" does, but only this model
      sees it. No rule reads it.
    - A tap in the few milliseconds in which the Memory Bank is written counts as a tap after it.
    - Two taps on Save never have the same time. On the real devices they can, in the same millisecond.
    - A save of another device counts as seen when it has the time of the document on the screen. Only an Undo
      gives two saves one time, and the Learner sees one phrase.
    - A save is gone when the browser drops the only copy of it before the account has one.
    - A removal is forgotten when the browser drops the Memory Bank before the record knew of it, or when the
      app went away between Put and Mark and the phrase is removed before the next exchange. The phrase
      then stays saved, and the Learner removes it once more.
    - After a lost record a removed save and its Undo, which have one time, cannot be told apart. When in
      doubt the phrase stays saved, so NoneReturns promises nothing after a lost record. NoneIsLost does.
    - Signing in and out, and who owns the data: AccountAreas.tla.
*)

EXTENDS Integers, FiniteSets, TLC

CONSTANTS DEVICES, MAX_SAVES, MAX_CRASHES, MAX_LOST_BANKS, MAX_LOST_RECORDS, WITHOUT

Rules == {
  "undo is a new save",
  "a removal ends only what was shown",
  "a removal ends every save that was shown",
  "missing is not removed",
  "the Memory Bank is written before the record says so",
  "taps wait for the exchange",
  "a tap that waits goes before the exchange",
  "only what was on the screen counts as shown"
}
ASSUME WITHOUT \subseteq Rules
Has(rule) == rule \notin WITHOUT

AnyDevice == Permutations(DEVICES)
Nrs == 1..MAX_SAVES
Ids == 1..(MAX_SAVES + 1)
Empty == [is |-> "missing", at |-> 0, nr |-> 0]
NoTap == [is |-> "none", saw |-> {}]
Nothing == [i \in Ids |-> "no"]

VARIABLES
  bank,      \* per device: the document of the phrase: "missing", "saved" or "removed", its time, its nr
  known,     \* per device: what its record says of each save: "no", "arrived", "shown", "hiding", "ended"
  account,   \* what the account says of each save: "no", "live" or "ended"
  timeOf,    \* the time of each save, 0 while nobody has made it
  nrOf,      \* the nr of each save, 0 while nobody has made it
  request,   \* per device: what is on its way to the account, or Nothing
  answer,    \* per device: what is on its way back, or Nothing
  phase,     \* per device: "idle", "received", "put"
  wanted,    \* the nrs that nobody who saw them has removed
  removedOn, \* per device: the nrs that were removed there
  noted,     \* per device: the nrs of which its record has ever said that they ended
  forgotten, \* a removal had no note that lasted, see the assumptions
  interrupted, \* per device: the app went away between Put and Mark
  waiting,   \* per device: a tap that is noted and not yet carried out, and the nrs that the Learner saw
  seenOn,    \* per device: the nrs that were ever on its screen
  rounds,    \* per device: exchanges since everything went quiet, or -1 before that
  taps, crashes, lostBanks, lostRecords

saves == <<account, timeOf, nrOf>>
wires == <<request, answer>>
ghosts == <<wanted, removedOn, noted, forgotten, interrupted>>
faults == <<crashes, lostBanks, lostRecords>>
ends == <<waiting, rounds>>
vars == <<seenOn, bank, known, saves, wires, phase, ghosts, ends, taps, faults>>

IsLive(state) == state \in {"arrived", "shown"}
LiveIn(record) == {i \in Ids : IsLive(record[i])}

----------------------------------------------------------------------------
\* The rules, over what a device can see: its document, its record and the times of the saves.

Settled(b, record) ==
  [i \in Ids |->
    CASE b.is = "saved" /\ record[i] = "arrived" /\
         (timeOf[i] = b.at \/ ~Has("only what was on the screen counts as shown")) -> "shown"
      [] b.is = "removed" /\ record[i] = "shown" ->
           IF timeOf[i] = b.at \/ Has("a removal ends every save that was shown") THEN "ended" ELSE "shown"
      [] b.is = "removed" /\ record[i] = "arrived" ->
           IF Has("a removal ends only what was shown") THEN "arrived" ELSE "ended"
      [] b.is = "missing" /\ record[i] = "shown" ->
           IF Has("missing is not removed") THEN "arrived" ELSE "ended"
      [] b.is # "saved" /\ record[i] = "hiding" -> "ended"
      [] OTHER -> record[i]]

\* What the record says once the account has answered.
Joined(record, said) ==
  [i \in Ids |->
    CASE said[i] = "ended" /\ IsLive(record[i]) ->
           IF Has("the Memory Bank is written before the record says so") THEN "hiding" ELSE "ended"
      [] said[i] = "ended" /\ record[i] = "no" -> "ended"
      [] said[i] = "live" /\ record[i] = "no" -> "arrived"
      [] OTHER -> record[i]]

AddsSave(b, record) ==
  /\ b.is = "saved"
  /\ \A i \in Ids : timeOf[i] = b.at =>
       record[i] = "no" \/ (record[i] = "ended" /\ Has("undo is a new save"))

NewId == CHOOSE i \in Ids : timeOf[i] = 0 /\ \A j \in Ids : timeOf[j] = 0 => i <= j

----------------------------------------------------------------------------

Init ==
  /\ bank = [d \in DEVICES |-> Empty]
  /\ known = [d \in DEVICES |-> Nothing]
  /\ account = Nothing
  /\ timeOf = [i \in Ids |-> 0]
  /\ nrOf = [i \in Ids |-> 0]
  /\ request = [d \in DEVICES |-> Nothing]
  /\ answer = [d \in DEVICES |-> Nothing]
  /\ phase = [d \in DEVICES |-> "idle"]
  /\ wanted = {}
  /\ removedOn = [d \in DEVICES |-> {}]
  /\ noted = [d \in DEVICES |-> {}]
  /\ forgotten = FALSE
  /\ interrupted = [d \in DEVICES |-> FALSE]
  /\ waiting = [d \in DEVICES |-> NoTap]
  /\ seenOn = [d \in DEVICES |-> {}]
  /\ rounds = [d \in DEVICES |-> -1]
  /\ taps = 0 /\ crashes = 0 /\ lostBanks = 0 /\ lostRecords = 0

\* Settles this record with the Memory Bank, joins what the account said, and writes it once. In the other order
\* an Undo that is not noted yet would be taken for a save of the same time that just arrived. An Undo after a lost record gets no save of its
\* own while the account still has the old one: it joins that one.
WriteSettled(d, said) ==
  LET record == known[d]
      adds == AddsSave(bank[d], record)
      settled == IF adds THEN [Settled(bank[d], record) EXCEPT ![NewId] = "shown"] ELSE Settled(bank[d], record)
      same == {i \in Ids : timeOf[i] = bank[d].at /\ record[i] \in {"arrived", "shown", "hiding"}}
      joins == bank[d].is = "saved" /\ ~adds /\ same # {} /\ \A i \in Ids : nrOf[i] # bank[d].nr
      joined == nrOf[CHOOSE i \in same : TRUE]
      others == UNION {removedOn[e] : e \in DEVICES \ {d}} IN
  /\ bank' = IF joins THEN [bank EXCEPT ![d].nr = joined] ELSE bank
  /\ wanted' = IF joins THEN (wanted \ {bank[d].nr}) \cup ({joined} \ others) ELSE wanted
  /\ removedOn' = IF joins THEN [removedOn EXCEPT ![d] = @ \ {joined}] ELSE removedOn
  /\ adds => \E i \in Ids : timeOf[i] = 0
  /\ known' = [known EXCEPT ![d] = Joined(settled, said)]
  /\ timeOf' = IF adds THEN [timeOf EXCEPT ![NewId] = bank[d].at] ELSE timeOf
  /\ nrOf' = IF adds THEN [nrOf EXCEPT ![NewId] = bank[d].nr] ELSE nrOf
  /\ noted' = [noted EXCEPT ![d] = @ \cup {nrOf[i] : i \in {j \in Ids : known'[d][j] = "ended"}}]

IsQuiet == \E d \in DEVICES : rounds[d] >= 0

\* A tap is noted at once, whatever runs. The Learner sees the document, and with it every save that is shown.
Tap(d) ==
  /\ ~IsQuiet /\ waiting[d] = NoTap
  /\ LET seen == {i \in Ids : known[d][i] = "shown" \/ (phase[d] = "put" /\ known[d][i] = "arrived")}
         saw == {bank[d].nr} \cup ({nrOf[i] : i \in seen} \cap seenOn[d]) IN
     \E tap \in {"save", "remove", "undo"} :
       /\ tap = "save" => bank[d].is # "saved" /\ taps < MAX_SAVES
       /\ tap = "remove" => bank[d].is = "saved"
       /\ tap = "undo" => bank[d].is = "removed"
       /\ waiting' = [waiting EXCEPT ![d] = [is |-> tap, saw |-> IF tap = "remove" THEN saw ELSE {}]]
  /\ UNCHANGED <<bank, known, saves, wires, phase, ghosts, rounds, taps, faults>>

MayCarryOut(d, tap) ==
  /\ waiting[d].is = tap
  /\ phase[d] = "idle" \/ ~Has("taps wait for the exchange")

\* A phrase that is there already keeps its place.
Save(d) ==
  /\ MayCarryOut(d, "save") /\ taps < MAX_SAVES
  /\ waiting' = [waiting EXCEPT ![d] = NoTap]
  /\ IF bank[d].is = "saved" THEN UNCHANGED <<bank, wanted, taps>>
     ELSE /\ taps' = taps + 1
          /\ bank' = [bank EXCEPT ![d] = [is |-> "saved", at |-> taps + 1, nr |-> taps + 1]]
          /\ wanted' = wanted \cup {taps + 1}
  /\ UNCHANGED <<known, saves, wires, phase, removedOn, noted, forgotten, interrupted, rounds, faults>>

\* While the record has not noticed the removal, Undo is as if nobody had tapped. After that it saves anew.
Undo(d) ==
  /\ MayCarryOut(d, "undo")
  /\ waiting' = [waiting EXCEPT ![d] = NoTap]
  /\ LET unnoticed == {bank[d].nr} \cup {nrOf[i] : i \in {j \in Ids : known[d][j] = "shown"}}
         back == unnoticed \cap removedOn[d]
         others == UNION {removedOn[e] : e \in DEVICES \ {d}} IN
     CASE bank[d].is # "removed" -> UNCHANGED <<bank, wanted, removedOn, taps>>
       [] bank[d].is = "removed" /\ bank[d].nr \in noted[d] ->
            /\ taps < MAX_SAVES
            /\ taps' = taps + 1
            /\ bank' = [bank EXCEPT ![d] = [@ EXCEPT !.is = "saved", !.nr = taps + 1]]
            /\ wanted' = wanted \cup {taps + 1}
            /\ UNCHANGED removedOn
       [] OTHER ->
            /\ bank' = [bank EXCEPT ![d].is = "saved"]
            /\ wanted' = wanted \cup (back \ others)
            /\ removedOn' = [removedOn EXCEPT ![d] = @ \ back]
            /\ UNCHANGED taps
  /\ UNCHANGED <<known, saves, wires, phase, noted, forgotten, interrupted, rounds, faults>>

\* The Learner removes what they saw when they tapped.
Remove(d) ==
  /\ MayCarryOut(d, "remove")
  /\ waiting' = [waiting EXCEPT ![d] = NoTap]
  /\ bank' = [bank EXCEPT ![d].is = IF @ = "saved" THEN "removed" ELSE @]
  /\ forgotten' = (forgotten \/ (interrupted[d] /\ \E i \in Ids : known[d][i] = "arrived"))
  /\ wanted' = wanted \ waiting[d].saw
  /\ removedOn' = [removedOn EXCEPT ![d] = @ \cup waiting[d].saw]
  /\ UNCHANGED <<known, saves, wires, phase, noted, interrupted, rounds, taps, faults>>

TapGoesFirst(d) == waiting[d] = NoTap \/ ~Has("a tap that waits goes before the exchange")

Send(d) ==
  /\ TapGoesFirst(d)
  /\ phase[d] = "idle" /\ request[d] = Nothing /\ answer[d] = Nothing
  /\ WriteSettled(d, Nothing)
  /\ request' = [request EXCEPT ![d] =
       [i \in Ids |-> CASE IsLive(known'[d][i]) -> "live"
                        [] known'[d][i] \in {"hiding", "ended"} -> "ended"
                        [] OTHER -> "asked"]]
  /\ UNCHANGED <<account, answer, phase, forgotten, interrupted, ends, taps, faults>>

\* The account joins the request. It may do so twice, and the answer may be lost.
Apply(d) ==
  /\ request[d] # Nothing
  /\ account' = [i \in Ids |->
       CASE "ended" \in {account[i], request[d][i]} -> "ended"
         [] "live" \in {account[i], request[d][i]} -> "live"
         [] OTHER -> "no"]
  /\ answer' = [answer EXCEPT ![d] = [i \in Ids |-> IF account'[i] = "no" THEN "asked" ELSE account'[i]]]
  /\ UNCHANGED <<bank, known, timeOf, nrOf, request, phase, ghosts, ends, taps, faults>>

Receive(d) ==
  /\ TapGoesFirst(d)
  /\ phase[d] = "idle" /\ answer[d] # Nothing
  /\ WriteSettled(d, answer[d])
  /\ request' = [request EXCEPT ![d] = Nothing]
  /\ answer' = [answer EXCEPT ![d] = Nothing]
  /\ phase' = [phase EXCEPT ![d] = "received"]
  /\ UNCHANGED <<account, forgotten, interrupted, ends, taps, faults>>

Put(d) ==
  /\ TapGoesFirst(d)
  /\ phase[d] = "received"
  /\ LET live == {i \in Ids : IsLive(known[d][i])}
         same == {i \in live : timeOf[i] = bank[d].at}
         newest == CHOOSE i \in live : \A j \in live : timeOf[j] <= timeOf[i]
         sameOne == CHOOSE i \in same : TRUE IN
     bank' = [bank EXCEPT ![d] =
       IF live = {} THEN (IF @.is = "saved" THEN [@ EXCEPT !.is = "removed"] ELSE @)
       ELSE IF @.is = "saved" /\ same # {}
       THEN (IF \E i \in same : nrOf[i] = @.nr THEN @ ELSE [@ EXCEPT !.nr = nrOf[sameOne]])
       ELSE [is |-> "saved", at |-> timeOf[newest], nr |-> nrOf[newest]]]
  /\ phase' = [phase EXCEPT ![d] = "put"]
  /\ UNCHANGED <<known, saves, wires, ghosts, ends, taps, faults>>

Mark(d) ==
  /\ phase[d] = "put"
  /\ known' = [known EXCEPT ![d] = [i \in Ids |->
       CASE @[i] = "arrived" -> "shown" [] @[i] = "hiding" -> "ended" [] OTHER -> @[i]]]
  /\ noted' = [noted EXCEPT ![d] = @ \cup {nrOf[i] : i \in {j \in Ids : known'[d][j] = "ended"}}]
  /\ phase' = [phase EXCEPT ![d] = "idle"]
  /\ interrupted' = [interrupted EXCEPT ![d] = FALSE]
  /\ rounds' = [rounds EXCEPT ![d] = IF @ < 0 THEN @ ELSE @ + 1]
  /\ UNCHANGED <<bank, saves, wires, wanted, removedOn, forgotten, waiting, taps, faults>>

\* A tap came after the answer was joined: the exchange stops, and what arrived is shown by the next one.
Stop(d) ==
  /\ phase[d] = "received" /\ waiting[d] # NoTap /\ Has("a tap that waits goes before the exchange")
  /\ phase' = [phase EXCEPT ![d] = "idle"]
  /\ UNCHANGED <<bank, known, saves, wires, ghosts, ends, taps, faults>>

\* The app is gone at any step, or the signal is. A request may have reached the account before.
Crash(d) ==
  /\ ~IsQuiet /\ crashes < MAX_CRASHES
  /\ crashes' = crashes + 1
  /\ phase' = [phase EXCEPT ![d] = "idle"]
  /\ interrupted' = [interrupted EXCEPT ![d] = @ \/ phase[d] = "put"]
  /\ request' = [request EXCEPT ![d] = Nothing]
  /\ answer' = [answer EXCEPT ![d] = Nothing]
  /\ UNCHANGED <<bank, known, saves, wanted, removedOn, noted, forgotten, ends, taps, lostBanks, lostRecords>>

\* The saves of which a copy is left on a device or in the account.
Held(banks, records) ==
  {banks[d].nr : d \in {e \in DEVICES : banks[e].is = "saved"}}
    \cup {nrOf[i] : i \in {j \in Ids : account[j] = "live" \/ \E d \in DEVICES : IsLive(records[d][j])}}

LoseBank(d) ==
  /\ ~IsQuiet /\ waiting[d] = NoTap /\ phase[d] = "idle" /\ lostBanks < MAX_LOST_BANKS /\ bank[d] # Empty
  /\ lostBanks' = lostBanks + 1
  /\ forgotten' = (forgotten \/ \E i \in Ids :
       nrOf[i] \in removedOn[d] /\ account[i] # "ended" /\ known[d][i] \notin {"hiding", "ended"})
  /\ bank' = [bank EXCEPT ![d] = Empty]
  /\ wanted' = wanted \cap Held(bank', known)
  /\ UNCHANGED <<known, saves, wires, phase, removedOn, noted, interrupted, ends, taps, crashes, lostRecords>>

LoseRecord(d) ==
  /\ ~IsQuiet /\ waiting[d] = NoTap /\ phase[d] = "idle" /\ lostRecords < MAX_LOST_RECORDS /\ known[d] # Nothing
  /\ lostRecords' = lostRecords + 1
  /\ known' = [known EXCEPT ![d] = Nothing]
  /\ wanted' = wanted \cap Held(bank, known')
  /\ UNCHANGED <<bank, saves, wires, phase, removedOn, noted, forgotten, interrupted, ends, taps, crashes, lostBanks>>

\* Nobody taps any more and nothing breaks. The devices exchange in turns.
GoQuiet ==
  /\ ~IsQuiet
  /\ \A d \in DEVICES : phase[d] = "idle" /\ waiting[d] = NoTap /\ request[d] = Nothing /\ answer[d] = Nothing
  /\ rounds' = [d \in DEVICES |-> 0]
  /\ UNCHANGED <<bank, known, saves, wires, phase, ghosts, waiting, taps, faults>>

EnoughRounds == 2
HasTurn(d) ==
  \/ ~IsQuiet
  \/ /\ rounds[d] < EnoughRounds
     /\ \A e \in DEVICES \ {d} : rounds[d] <= rounds[e] /\ phase[e] = "idle" /\ request[e] = Nothing

Step ==
  \/ GoQuiet
  \/ \E d \in DEVICES :
       \/ Tap(d) \/ Save(d) \/ Undo(d) \/ Remove(d) \/ Stop(d)
       \/ Crash(d) \/ LoseBank(d) \/ LoseRecord(d)
       \/ HasTurn(d) /\ (Send(d) \/ Apply(d) \/ Receive(d) \/ Put(d) \/ Mark(d))

\* The saves that this device knows and that have the time of its document.
Twins(d) == {nrOf[i] : i \in {j \in LiveIn(known[d]) : timeOf[j] = bank[d].at}}

\* What the screen shows follows the Memory Bank. No rule reads it.
Next ==
  /\ Step
  /\ seenOn' = [d \in DEVICES |-> seenOn[d]
       \cup (IF bank'[d].is = "saved" THEN {bank'[d].nr} \cup Twins(d)' ELSE {})
       \cup (IF phase[d] = "received" /\ phase'[d] = "put" THEN {nrOf[i] : i \in LiveIn(known[d])} ELSE {})]

Spec == Init /\ [][Next]_vars

\* Every device has told the account what it knows, and knows what the account says.
Agreed ==
  \A d \in DEVICES :
    /\ phase[d] = "idle" /\ waiting[d] = NoTap
    /\ ~AddsSave(bank[d], known[d])
    /\ Settled(bank[d], known[d]) = known[d]
    /\ \A i \in Ids : known[d][i] =
         CASE account[i] = "live" -> "shown" [] account[i] = "ended" -> "ended" [] OTHER -> "no"

TypeOK ==
  /\ \A d \in DEVICES : bank[d].is \in {"missing", "saved", "removed"} /\ bank[d].nr \in 0..MAX_SAVES
  /\ \A d \in DEVICES, i \in Ids : known[d][i] \in {"no", "arrived", "shown", "hiding", "ended"}
  /\ \A i \in Ids : account[i] \in {"no", "live", "ended"} /\ (nrOf[i] = 0 <=> timeOf[i] = 0)
  /\ wanted \subseteq Nrs

NoneIsLost == Agreed /\ wanted # {} => \A d \in DEVICES : bank[d].is = "saved"

NoneReturns ==
  Agreed /\ ~forgotten /\ lostRecords = 0 /\ (\E d \in DEVICES : bank[d].is = "saved") =>
    \E i \in Ids : account[i] = "live" /\ \A d \in DEVICES : nrOf[i] \notin removedOn[d]

HasFinished == \A d \in DEVICES : rounds[d] = EnoughRounds

\* Two quiet exchanges of each device are enough. Without this, a model in which nothing arrives would also hold.
AllAgreeInTheEnd == HasFinished => Agreed

\* Must be broken by the full set of rules: the end can be reached with a saved phrase and with a removed one.
NeverEndsSaved == ~(HasFinished /\ wanted # {} /\ taps = MAX_SAVES)
NeverEndsRemoved == ~(HasFinished /\ wanted = {} /\ taps = MAX_SAVES)

AllShowTheSame == Agreed => \A d, e \in DEVICES : bank[d].is = "saved" <=> bank[e].is = "saved"
=============================================================================
