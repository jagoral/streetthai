----------------------------- MODULE LineChecks -----------------------------
(*
  How well somebody can say a line is the same on every device of one account, and no check of it is lost.

  Promise: once every device has exchanged with the account, each of them holds every check that was made on any of
  them, and the line stands where it would stand if all had been made on one device. That one device is part of the
  model: it looks at the end of each day at the worst check of the day.

  Governing ADR:
    docs/adr/0008-better-auth-and-rxdb-sync.md, "Progress follows the account" and "The checks of a line are
    kept as days"

  Covered paths (correspondence targets):
    - packages/progress/lib/line-checks.ts
        Check    = addCheck
        Join     = joinChecks
        Standing = standingOf
    packages/progress/tests/line-checks.test.ts asks the functions for the same promise, with the real days between
    two returns and with lines that were known before their first check.
    - packages/progress/lib/device.ts
        Note    = noteFacts
        Send    = nextRequest
        Receive = receiveAnswer
    - packages/progress/lib/exchange.ts
        Apply = exchangeProgress
    - apps/web/src/sync/area-stores.ts
        the facts of Note = readFacts, and what Receive writes into the store = writeStores
    apps/web/tests/area-walks.ts walks these steps on the real stores, also beside an older version.

  Last confirmed sync commit:
    the change that adds packages/progress/lib/line-checks.ts

  Bounds: one line, because no step reads or writes the checks of another one, and two devices. LineChecks.cfg allows
  three checks in four days, each passed or failed. tools/tla/rule-proofs.ts adds the two other results with a lost
  answer, and a lost store, a server that was taken back and an older tab. `bun run verify:sync-wide` checks more of
  them at once.

  Rules: WITHOUT takes rules out. LineChecks.cfg takes none. tools/tla/check-rules.ts takes out one after the other and
  demands that the model then breaks the promise that the rule keeps.

  Assumptions & exclusions:
    - The returns are 1, 2 and 3 days apart and a line has three steps, so that few days reach all of them. No rule
      depends on how many days or steps there are.
    - Both devices have the same day. Clocks that are wrong, and a flight, are in the property tests.
    - Writing the store and then the record of an area is one indivisible step: both are in `localStorage`, and nothing
      else runs between them. A crash between the two leaves a store that knows more, as after a check.
    - A check is gone when the browser drops the only copy of it before the record knows it. So LoseStore waits for Note.
    - The latest 100 days of each result are kept. The model never comes near that.
    - What a line counted as before its first check is not in the model. The property tests show that the devices end alike
      then too, and that no join takes a step away, but not that the line stands where one device would stand.
    - An answer always says what the account holds of the line. The real one leaves it out when the device knows that
      version already. The property tests walk the versions.
    - addCheck leaves out a check that is better than another one of the same day, because the worst one counts.
    - Signing in and out, and who owns the data: AccountAreas.tla.
*)

EXTENDS Integers, FiniteSets, TLC

CONSTANTS DEVICES, RESULTS, LAST_DAY, MAX_CHECKS, MAX_LOST_ANSWERS, MAX_LOST_STORES, MAX_ROLLBACKS, MAX_OLD_TABS, WITHOUT

Rules == {
  "the days of both sides are put together",
  "the worst check of a day counts",
  "a return that is not due moves nothing up",
  "a first check finds a new line",
  "a line that could not be said is no mistake",
  "what the store no longer holds is not removed",
  "a check that is made while a request is on its way goes on waiting",
  "what a server cannot read goes on waiting",
  "a server keeps what it cannot read",
  "an older app keeps what it cannot read"
}
ASSUME WITHOUT \subseteq Rules
ASSUME RESULTS \subseteq {"unsaid", "passed", "unsure", "failed"}
Has(rule) == rule \notin WITHOUT

AnyDevice == Permutations(DEVICES)
Days == 1..LAST_DAY
AnyCheck == [day : Days, result : RESULTS]
MaxSteps == 3
Nothing == [is |-> FALSE, checks |-> {}]
NoAnswer == [is |-> FALSE, checks |-> {}, read |-> TRUE]

VARIABLES
  store,     \* per device: the checks that the app shows, in its own key
  record,    \* per device: the checks that its record of the progress knows
  waits,     \* per device: whether the record waits for the account
  account,   \* the checks that the account holds
  request,   \* per device: what is on its way to the account, or Nothing
  answer,    \* per device: what is on its way back, or Nothing; "read" says whether the server could read the kind
  isOlder,   \* the server was taken back to a version that does not know the kind
  today,
  made,      \* every check that was ever made
  rounds,    \* per device: exchanges since everything went quiet, or -1 before that
  one,       \* where one device would stand at the end of yesterday that had made every check
  lostAnswers, lostStores, rollbacks, oldTabs

wires == <<request, answer>>
faults == <<lostAnswers, lostStores, rollbacks, oldTabs>>
vars == <<store, record, waits, account, wires, isOlder, today, made, rounds, one, faults>>

----------------------------------------------------------------------------
\* The rules for a line, over the days on which it was checked.

Rest(steps) == IF steps = 0 THEN 1 ELSE IF steps = 1 THEN 2 ELSE 3
Min(a, b) == IF a <= b THEN a ELSE b
Unknown == [steps |-> -1, planned |-> 0, due |-> 0]
From(steps, day) == [steps |-> steps, planned |-> day + Rest(steps), due |-> day + Rest(steps)]

ResultOn(checks, day) ==
  LET on == {c.result : c \in {d \in checks : d.day = day}} IN
  CASE on = {} -> "none"
    [] on # {} /\ ~Has("the worst check of a day counts") /\ "passed" \in on -> "passed"
    [] "failed" \in on -> "failed"
    [] "unsure" \in on -> "unsure"
    [] "passed" \in on -> "passed"
    [] Has("a line that could not be said is no mistake") -> "unsaid"
    [] OTHER -> "failed"

After(plan, result, day) ==
  CASE result = "none" -> plan
    [] plan = Unknown /\ result = "unsaid" -> [From(0, day) EXCEPT !.due = day]
    [] plan = Unknown /\ Has("a first check finds a new line") -> From(0, day)
    [] plan = Unknown -> IF result = "passed" THEN From(1, day) ELSE From(0, day)
    [] result = "unsaid" -> [plan EXCEPT !.due = Min(@, day)]
    [] result = "failed" -> [steps |-> Min(plan.steps, 1), planned |-> day + 1, due |-> day + 1]
    [] result = "unsure" -> [plan EXCEPT !.due = day + 1]
    [] day < plan.planned /\ Has("a return that is not due moves nothing up") -> [plan EXCEPT !.due = plan.planned]
    [] OTHER -> From(Min(plan.steps + 1, MaxSteps), day)

RECURSIVE StandingAt(_, _)
StandingAt(checks, day) ==
  IF day = 0 THEN Unknown ELSE After(StandingAt(checks, day - 1), ResultOn(checks, day), day)
Standing(checks) == StandingAt(checks, LAST_DAY)

\* The one device, written down apart from the rules above, so that a rule that is taken out changes only those.
WorstOn(day) ==
  LET on == {c.result : c \in {d \in made : d.day = day}} IN
  IF on = {} THEN "none" ELSE IF "failed" \in on THEN "failed"
  ELSE IF "unsure" \in on THEN "unsure" ELSE IF on = {"unsaid"} THEN "unsaid" ELSE "passed"
OneAfter(plan, day) ==
  LET worst == WorstOn(day) IN
  CASE worst = "none" -> plan
    [] worst = "unsaid" ->
         IF plan = Unknown THEN [steps |-> 0, planned |-> day + 1, due |-> day]
         ELSE [plan EXCEPT !.due = IF @ > day THEN day ELSE @]
    [] plan = Unknown -> From(0, day)
    [] worst = "failed" -> [steps |-> IF plan.steps > 1 THEN 1 ELSE plan.steps, planned |-> day + 1, due |-> day + 1]
    [] worst = "unsure" -> [plan EXCEPT !.due = day + 1]
    [] day >= plan.planned -> From(IF plan.steps = MaxSteps THEN MaxSteps ELSE plan.steps + 1, day)
    [] OTHER -> [plan EXCEPT !.due = plan.planned]

Newest(checks) == IF checks = {} THEN 0 ELSE CHOOSE d \in {c.day : c \in checks} : \A c \in checks : c.day <= d
Join(held, sent) ==
  IF Has("the days of both sides are put together") THEN held \cup sent
  ELSE IF Newest(sent) >= Newest(held) THEN sent ELSE held

----------------------------------------------------------------------------

Init ==
  /\ store = [d \in DEVICES |-> {}]
  /\ record = [d \in DEVICES |-> {}]
  /\ waits = [d \in DEVICES |-> FALSE]
  /\ account = {}
  /\ request = [d \in DEVICES |-> Nothing]
  /\ answer = [d \in DEVICES |-> NoAnswer]
  /\ isOlder = FALSE
  /\ today = 1
  /\ made = {}
  /\ rounds = [d \in DEVICES |-> -1]
  /\ one = Unknown
  /\ lostAnswers = 0 /\ lostStores = 0 /\ rollbacks = 0 /\ oldTabs = 0

IsQuiet == \E d \in DEVICES : rounds[d] >= 0

\* The Learner says the line. The app writes only its own key.
Check(d) ==
  /\ ~IsQuiet
  /\ \E result \in RESULTS :
       LET check == [day |-> today, result |-> result] IN
       /\ check \notin store[d]
       /\ check \in made \/ Cardinality(made) < MAX_CHECKS
       /\ store' = [store EXCEPT ![d] = @ \cup {check}]
       /\ made' = made \cup {check}
  /\ UNCHANGED <<record, waits, account, wires, isOlder, today, rounds, one, faults>>

NextDay ==
  /\ ~IsQuiet /\ today < LAST_DAY
  /\ today' = today + 1
  /\ one' = OneAfter(one, today)
  /\ UNCHANGED <<store, record, waits, account, wires, isOlder, made, rounds, faults>>

\* What the record says once it has read the store.
Noted(d) ==
  IF Has("what the store no longer holds is not removed") THEN Join(record[d], store[d]) ELSE store[d]

Send(d) ==
  /\ request[d] = Nothing /\ answer[d] = NoAnswer
  /\ record' = [record EXCEPT ![d] = Noted(d)]
  /\ waits' = [waits EXCEPT ![d] = @ \/ Noted(d) # record[d]]
  /\ request' = [request EXCEPT ![d] = [is |-> TRUE, checks |-> IF waits'[d] THEN Noted(d) ELSE {}]]
  /\ UNCHANGED <<store, account, answer, isOlder, today, made, rounds, one, faults>>

\* A server that does not know the kind takes nothing of it, and hands on what it holds.
Apply(d) ==
  /\ request[d].is
  /\ account' = IF ~isOlder THEN Join(account, request[d].checks)
                ELSE IF Has("a server keeps what it cannot read") THEN account ELSE {}
  /\ answer' = [answer EXCEPT ![d] = [is |-> TRUE, checks |-> account', read |-> ~isOlder]]
  /\ UNCHANGED <<store, record, waits, request, isOlder, today, made, rounds, one, faults>>

\* The app notes its store once more, joins the answer, and writes the store and then the record.
Receive(d) ==
  /\ answer[d].is
  /\ LET noted == Noted(d)
         isSame == noted = request[d].checks \/ ~Has("a check that is made while a request is on its way goes on waiting")
         isRead == answer[d].read \/ ~Has("what a server cannot read goes on waiting")
         isSent == request[d].checks # {} IN
     /\ record' = [record EXCEPT ![d] = Join(noted, answer[d].checks)]
     /\ store' = [store EXCEPT ![d] = Join(@, record'[d])]
     /\ waits' = [waits EXCEPT ![d] = IF isSent /\ isSame /\ isRead THEN FALSE ELSE @ \/ noted # record[d]]
  /\ request' = [request EXCEPT ![d] = Nothing]
  /\ answer' = [answer EXCEPT ![d] = NoAnswer]
  /\ rounds' = [rounds EXCEPT ![d] = IF @ < 0 THEN @ ELSE @ + 1]
  /\ UNCHANGED <<account, isOlder, today, made, one, faults>>

\* The request may have reached the account before. The next one says all of it again.
LoseAnswer(d) ==
  /\ ~IsQuiet /\ request[d].is /\ lostAnswers < MAX_LOST_ANSWERS
  /\ lostAnswers' = lostAnswers + 1
  /\ request' = [request EXCEPT ![d] = Nothing]
  /\ answer' = [answer EXCEPT ![d] = NoAnswer]
  /\ UNCHANGED <<store, record, waits, account, isOlder, today, made, rounds, one, lostStores, rollbacks, oldTabs>>

\* The browser drops the key of the checks and keeps the record.
LoseStore(d) ==
  /\ ~IsQuiet /\ lostStores < MAX_LOST_STORES /\ store[d] # {} /\ store[d] \subseteq record[d]
  /\ lostStores' = lostStores + 1
  /\ store' = [store EXCEPT ![d] = {}]
  /\ UNCHANGED <<record, waits, account, wires, isOlder, today, made, rounds, one, lostAnswers, rollbacks, oldTabs>>

Rollback ==
  /\ ~IsQuiet /\ rollbacks < 2 * MAX_ROLLBACKS
  /\ rollbacks' = rollbacks + 1
  /\ isOlder' = ~isOlder
  /\ UNCHANGED <<store, record, waits, account, wires, today, made, rounds, one, lostAnswers, lostStores, oldTabs>>

\* A tab with an older app exchanges in the same area. It sends no check, and its answer goes into the record only.
OldTab(d) ==
  /\ ~IsQuiet /\ oldTabs < MAX_OLD_TABS /\ request[d] = Nothing /\ answer[d] = NoAnswer
  /\ oldTabs' = oldTabs + 1
  /\ record' = [record EXCEPT ![d] =
       IF ~Has("an older app keeps what it cannot read") THEN {}
       ELSE IF waits[d] THEN @ ELSE account]
  /\ waits' = [waits EXCEPT ![d] = @ /\ Has("an older app keeps what it cannot read")]
  /\ UNCHANGED <<store, account, wires, isOlder, today, made, rounds, one, lostAnswers, lostStores, rollbacks>>

\* Nobody checks a line any more and nothing breaks. The devices exchange in turns, with a server that is new again.
GoQuiet ==
  /\ ~IsQuiet /\ ~isOlder
  /\ \A d \in DEVICES : request[d] = Nothing /\ answer[d] = NoAnswer
  /\ rounds' = [d \in DEVICES |-> 0]
  /\ UNCHANGED <<store, record, waits, account, wires, isOlder, today, made, one, faults>>

EnoughRounds == 2
HasTurn(d) ==
  \/ ~IsQuiet
  \/ /\ rounds[d] < EnoughRounds
     /\ \A e \in DEVICES \ {d} : rounds[d] <= rounds[e] /\ request[e] = Nothing

Next ==
  \/ NextDay \/ Rollback \/ GoQuiet
  \/ \E d \in DEVICES :
       \/ Check(d) \/ LoseAnswer(d) \/ LoseStore(d) \/ OldTab(d)
       \/ HasTurn(d) /\ (Send(d) \/ Apply(d) \/ Receive(d))

Spec == Init /\ [][Next]_vars

----------------------------------------------------------------------------

HasFinished == \A d \in DEVICES : rounds[d] = EnoughRounds
OneDevice == OneAfter(one, today)
AreSame(plan, other) == plan.steps = other.steps /\ plan.due = other.due

TypeOK ==
  /\ \A d \in DEVICES : store[d] \subseteq AnyCheck /\ record[d] \subseteq AnyCheck
  /\ account \subseteq made /\ today \in Days

\* The account, and every device, holds each check in the end, and nothing waits any more.
NoCheckIsLost ==
  HasFinished => account = made /\ \A d \in DEVICES : store[d] = made /\ record[d] = made /\ ~waits[d]

\* What is not noted as waiting is in the account, so that an area may be deleted after a sign-out.
ConfirmedIsStored == \A d \in DEVICES : ~waits[d] => record[d] \subseteq account

AsOnOneDevice == HasFinished => \A d \in DEVICES : AreSame(Standing(store[d]), OneDevice)

\* Seen on each device at each moment, also while it has not heard of the other one.
OneStepADay ==
  \A d \in DEVICES : \A day \in Days :
    LET before == StandingAt(store[d], day - 1)
        after == StandingAt(store[d], day) IN
    /\ after.steps <= before.steps + 1
    /\ after.steps > before.steps /\ before # Unknown => day >= before.planned

\* Must be broken by the full set of rules: the ends can be reached.
NeverEndsHigh == ~(HasFinished /\ Standing(account).steps >= 2)
NeverEndsAfterAFail == ~(HasFinished /\ Standing(account).steps = 1 /\ \E c \in account : c.result = "failed")
=============================================================================
