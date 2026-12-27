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
        Receive  = joinSaves, then settleSaves, written as one record
        Put      = toShow
        Mark     = markShown
        Apply    = joinSaves
    packages/progress/tests/sync.verify.test.ts walks these steps on the functions.
    The exchange itself (Send, Put on the Memory Bank, the lock around Receive, Put and Mark) has no code
    yet. The change that adds it confirms the correspondence.

  Last confirmed sync commit:
    the functions above land together with this model; the exchange is not confirmed yet

  Bounds: one phrase, because no step reads or writes another one, and two devices. SavedSync.cfg allows
  two saves and one crash; tools/tla/rule-proofs.ts adds a lost database, a lost record, and three saves.
  All of them at once held for two saves on 27 Dec 2026.

  Rules: WITHOUT takes rules out. SavedSync.cfg takes none. tools/tla/check-rules.ts takes out one after the
  other and demands that the model then breaks the promise that the rule keeps.

  Assumptions & exclusions:
    - One write of the Memory Bank and one of the record are each one indivisible step.
    - Undo puts back the old time, so a time does not tell two saves apart. "nr" does, but only this model
      sees it. No rule reads it.
    - Two taps on Save never have the same time. On the real devices they can, in the same millisecond.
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
  "taps wait for the exchange"
}
ASSUME WITHOUT \subseteq Rules
Has(rule) == rule \notin WITHOUT

AnyDevice == Permutations(DEVICES)
Nrs == 1..MAX_SAVES
Ids == 1..(MAX_SAVES + 1)
Empty == [is |-> "missing", at |-> 0, nr |-> 0]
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
  taps, crashes, lostBanks, lostRecords

saves == <<account, timeOf, nrOf>>
wires == <<request, answer>>
ghosts == <<wanted, removedOn, noted, forgotten, interrupted>>
faults == <<crashes, lostBanks, lostRecords>>
vars == <<bank, known, saves, wires, phase, ghosts, taps, faults>>

IsLive(state) == state \in {"arrived", "shown"}

----------------------------------------------------------------------------
\* The rules, over what a device can see: its document, its record and the times of the saves.

Settled(b, record) ==
  [i \in Ids |->
    CASE b.is = "saved" /\ record[i] = "arrived" -> "shown"
      [] b.is = "removed" /\ record[i] = "shown" ->
           IF timeOf[i] = b.at \/ Has("a removal ends every save that was shown") THEN "ended" ELSE "shown"
      [] b.is = "removed" /\ record[i] = "arrived" ->
           IF Has("a removal ends only what was shown") THEN "arrived" ELSE "ended"
      [] b.is = "missing" /\ record[i] = "shown" ->
           IF Has("missing is not removed") THEN "arrived" ELSE "ended"
      [] b.is # "saved" /\ record[i] = "hiding" -> "ended"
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
  /\ taps = 0 /\ crashes = 0 /\ lostBanks = 0 /\ lostRecords = 0

\* Settles this record with the Memory Bank and writes it. An Undo after a lost record gets no save of its
\* own while the account still has the old one: it joins that one.
WriteSettled(d, record) ==
  LET adds == AddsSave(bank[d], record)
      same == {i \in Ids : timeOf[i] = bank[d].at /\ record[i] \in {"arrived", "shown", "hiding"}}
      joins == bank[d].is = "saved" /\ ~adds /\ same # {} /\ \A i \in Ids : nrOf[i] # bank[d].nr
      joined == nrOf[CHOOSE i \in same : TRUE]
      others == UNION {removedOn[e] : e \in DEVICES \ {d}} IN
  /\ bank' = IF joins THEN [bank EXCEPT ![d].nr = joined] ELSE bank
  /\ wanted' = IF joins THEN (wanted \ {bank[d].nr}) \cup ({joined} \ others) ELSE wanted
  /\ removedOn' = IF joins THEN [removedOn EXCEPT ![d] = @ \ {joined}] ELSE removedOn
  /\ adds => \E i \in Ids : timeOf[i] = 0
  /\ known' = [known EXCEPT ![d] =
       IF adds THEN [Settled(bank[d], record) EXCEPT ![NewId] = "shown"] ELSE Settled(bank[d], record)]
  /\ timeOf' = IF adds THEN [timeOf EXCEPT ![NewId] = bank[d].at] ELSE timeOf
  /\ nrOf' = IF adds THEN [nrOf EXCEPT ![NewId] = bank[d].nr] ELSE nrOf
  /\ noted' = [noted EXCEPT ![d] = @ \cup {nrOf[i] : i \in {j \in Ids : known'[d][j] = "ended"}}]

CanTap(d) == (phase[d] = "idle" \/ ~Has("taps wait for the exchange")) /\ taps < MAX_SAVES

Save(d) ==
  /\ CanTap(d) /\ bank[d].is # "saved"
  /\ taps' = taps + 1
  /\ bank' = [bank EXCEPT ![d] = [is |-> "saved", at |-> taps + 1, nr |-> taps + 1]]
  /\ wanted' = wanted \cup {taps + 1}
  /\ UNCHANGED <<known, saves, wires, phase, removedOn, noted, forgotten, interrupted, faults>>

\* While the record has not noticed the removal, Undo is as if nobody had tapped. After that it saves anew.
Undo(d) ==
  /\ CanTap(d) /\ bank[d].is = "removed"
  /\ LET noticed == bank[d].nr \in noted[d]
         unnoticed == {bank[d].nr} \cup {nrOf[i] : i \in {j \in Ids : known[d][j] = "shown"}}
         back == unnoticed \cap removedOn[d]
         others == UNION {removedOn[e] : e \in DEVICES \ {d}} IN
     IF noticed
     THEN /\ taps' = taps + 1
          /\ bank' = [bank EXCEPT ![d] = [@ EXCEPT !.is = "saved", !.nr = taps + 1]]
          /\ wanted' = wanted \cup {taps + 1}
          /\ UNCHANGED removedOn
     ELSE /\ bank' = [bank EXCEPT ![d].is = "saved"]
          /\ wanted' = wanted \cup (back \ others)
          /\ removedOn' = [removedOn EXCEPT ![d] = @ \ back]
          /\ UNCHANGED taps
  /\ UNCHANGED <<known, saves, wires, phase, noted, forgotten, interrupted, faults>>

\* The Learner removes what they see: every save that this device has shown.
Remove(d) ==
  /\ phase[d] = "idle" \/ ~Has("taps wait for the exchange")
  /\ bank[d].is = "saved"
  /\ bank' = [bank EXCEPT ![d].is = "removed"]
  /\ forgotten' = (forgotten \/ (interrupted[d] /\ \E i \in Ids : known[d][i] = "arrived"))
  /\ LET ends == {bank[d].nr} \cup {nrOf[i] : i \in {j \in Ids : known[d][j] = "shown"}} IN
     /\ wanted' = wanted \ ends
     /\ removedOn' = [removedOn EXCEPT ![d] = @ \cup ends]
  /\ UNCHANGED <<known, saves, wires, phase, noted, interrupted, taps, faults>>

Send(d) ==
  /\ phase[d] = "idle" /\ request[d] = Nothing /\ answer[d] = Nothing
  /\ WriteSettled(d, known[d])
  /\ request' = [request EXCEPT ![d] =
       [i \in Ids |-> CASE IsLive(known'[d][i]) -> "live"
                        [] known'[d][i] \in {"hiding", "ended"} -> "ended"
                        [] OTHER -> "asked"]]
  /\ UNCHANGED <<account, answer, phase, forgotten, interrupted, taps, faults>>

\* The account joins the request. It may do so twice, and the answer may be lost.
Apply(d) ==
  /\ request[d] # Nothing
  /\ account' = [i \in Ids |->
       CASE "ended" \in {account[i], request[d][i]} -> "ended"
         [] "live" \in {account[i], request[d][i]} -> "live"
         [] OTHER -> "no"]
  /\ answer' = [answer EXCEPT ![d] = [i \in Ids |-> IF account'[i] = "no" THEN "asked" ELSE account'[i]]]
  /\ UNCHANGED <<bank, known, timeOf, nrOf, request, phase, ghosts, taps, faults>>

Receive(d) ==
  /\ phase[d] = "idle" /\ answer[d] # Nothing
  /\ WriteSettled(d, [i \in Ids |->
       CASE answer[d][i] = "ended" /\ known[d][i] = "shown" ->
              IF Has("the Memory Bank is written before the record says so") THEN "hiding" ELSE "ended"
         [] answer[d][i] = "ended" /\ known[d][i] \in {"no", "arrived"} -> "ended"
         [] answer[d][i] = "live" /\ known[d][i] = "no" -> "arrived"
         [] OTHER -> known[d][i]])
  /\ request' = [request EXCEPT ![d] = Nothing]
  /\ answer' = [answer EXCEPT ![d] = Nothing]
  /\ phase' = [phase EXCEPT ![d] = "received"]
  /\ UNCHANGED <<account, forgotten, interrupted, taps, faults>>

Put(d) ==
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
  /\ UNCHANGED <<known, saves, wires, ghosts, taps, faults>>

Mark(d) ==
  /\ phase[d] = "put"
  /\ known' = [known EXCEPT ![d] = [i \in Ids |->
       CASE @[i] = "arrived" -> "shown" [] @[i] = "hiding" -> "ended" [] OTHER -> @[i]]]
  /\ noted' = [noted EXCEPT ![d] = @ \cup {nrOf[i] : i \in {j \in Ids : known'[d][j] = "ended"}}]
  /\ phase' = [phase EXCEPT ![d] = "idle"]
  /\ interrupted' = [interrupted EXCEPT ![d] = FALSE]
  /\ UNCHANGED <<bank, saves, wires, wanted, removedOn, forgotten, taps, faults>>

\* The app is gone at any step, or the signal is. A request may have reached the account before.
Crash(d) ==
  /\ crashes < MAX_CRASHES
  /\ crashes' = crashes + 1
  /\ phase' = [phase EXCEPT ![d] = "idle"]
  /\ interrupted' = [interrupted EXCEPT ![d] = @ \/ phase[d] = "put"]
  /\ request' = [request EXCEPT ![d] = Nothing]
  /\ answer' = [answer EXCEPT ![d] = Nothing]
  /\ UNCHANGED <<bank, known, saves, wanted, removedOn, noted, forgotten, taps, lostBanks, lostRecords>>

\* The saves of which a copy is left on a device or in the account.
Held(banks, records) ==
  {banks[d].nr : d \in {e \in DEVICES : banks[e].is = "saved"}}
    \cup {nrOf[i] : i \in {j \in Ids : account[j] = "live" \/ \E d \in DEVICES : IsLive(records[d][j])}}

LoseBank(d) ==
  /\ phase[d] = "idle" /\ lostBanks < MAX_LOST_BANKS /\ bank[d] # Empty
  /\ lostBanks' = lostBanks + 1
  /\ forgotten' = (forgotten \/ \E i \in Ids :
       nrOf[i] \in removedOn[d] /\ account[i] # "ended" /\ known[d][i] \notin {"hiding", "ended"})
  /\ bank' = [bank EXCEPT ![d] = Empty]
  /\ wanted' = wanted \cap Held(bank', known)
  /\ UNCHANGED <<known, saves, wires, phase, removedOn, noted, interrupted, taps, crashes, lostRecords>>

LoseRecord(d) ==
  /\ phase[d] = "idle" /\ lostRecords < MAX_LOST_RECORDS /\ known[d] # Nothing
  /\ lostRecords' = lostRecords + 1
  /\ known' = [known EXCEPT ![d] = Nothing]
  /\ wanted' = wanted \cap Held(bank, known')
  /\ UNCHANGED <<bank, saves, wires, phase, removedOn, noted, forgotten, interrupted, taps, crashes, lostBanks>>

Next ==
  \E d \in DEVICES :
    \/ Save(d) \/ Undo(d) \/ Remove(d)
    \/ Send(d) \/ Apply(d) \/ Receive(d) \/ Put(d) \/ Mark(d)
    \/ Crash(d) \/ LoseBank(d) \/ LoseRecord(d)

Spec == Init /\ [][Next]_vars

\* Every device has told the account what it knows, and knows what the account says.
Agreed ==
  \A d \in DEVICES :
    /\ phase[d] = "idle"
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

AllShowTheSame == Agreed => \A d, e \in DEVICES : bank[d].is = "saved" <=> bank[e].is = "saved"
=============================================================================
