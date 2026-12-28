---------------------------- MODULE PassMonthly ----------------------------
(*
  The Thailand Pass as a monthly subscription at Paddle: 7 free days, then one
  payment for each month until somebody cancels.

  Governing ADR:
    docs/adr/0012-entitlements-and-paddle-checkout.md

  Each state is what exists in the code:
    - paddle[s]   one subscription at Paddle, which is the truth
    - payments    the payments that Paddle took, and whether they went back
    - row         the row of the account in `learner_entitlements`
    - messages    every message that Paddle ever sent. Each may come late, twice
                  or never, because `Deliver` picks any of them or none
    - copy        a copy of the row in another place, such as a preview
  `wish`, `inTime`, `newest`, `wrongEnd` and `strangerEnded` only remember what
  happened, for the promises.

  Time. One step is about an hour near a payment, and stands for days between
  them. The free days last FREE steps and a month MONTH steps. In the last step
  before a payment Paddle refuses each change (its last 30 minutes). `clock`
  gives each event a number, so that two events of the same step have an order.

  Assumptions and exclusions:
    - The server looks at Paddle at least once in each step, after the payment of
      that step. When Paddle or the server is away for longer than the hour of
      grace, the app may lock too early; the next look opens it again.
    - One request to Paddle or to the database is one step. A crash between two
      of them is a run in which the second one comes later or after other steps.
    - The clocks of Paddle and of our server agree.
    - A running 90-day Pass is not in here: it only makes the free days longer.
    - A tax, an amount and the words of the form are checked in tests.

  What Paddle's sandbox showed on 28 December 2026, and this model follows:
    - on a payment day Paddle says "active" with the new month first, and only
      seconds later "past_due" when the card is refused (`Charge`);
    - a refused payment moves the period on all the same (`EndOf`);
    - a payment that went through brings no new message about the subscription;
    - in the last 30 minutes both ways to cancel are refused (`IsLocked`);
    - a planned cancel can be taken back.
*)

EXTENDS Integers, FiniteSets

CONSTANTS FREE, MONTH, MAX_TIME, MAX_CHANGES, WITHOUT

Rules == {
  "the newest message wins",
  "a refused payment opens nothing",
  "a cancel is written down before Paddle is asked",
  "a payment after a cancel goes back",
  "a payment goes back before its subscription ends",
  "the row is brought up to date before a subscription ends",
  "a cancel that Paddle refused is asked again",
  "one subscription for one account",
  "free days are given once",
  "a deleted account pays nothing",
  "the server looks at Paddle by itself",
  "an unknown account is not a deleted one",
  "only one place ends subscriptions",
  "one hour more while the payment is on its way"
}

ASSUME WITHOUT \subseteq Rules
Has(rule) == rule \notin WITHOUT

Subs == {1, 2}
None == 0
Live == {"trialing", "active", "past_due"}

VARIABLES now, clock, paddle, checkout, payments, messages, row, copy,
          goneAt, wish, takingBack, wrongEnd, strangerEnded, inTime, newest

vars == <<now, clock, paddle, checkout, payments, messages, row, copy,
          goneAt, wish, takingBack, wrongEnd, strangerEnded, inTime, newest>>

deleted == goneAt # 0

NoSub == [st |-> "none", from |-> 0, to |-> 0, planned |-> FALSE, owes |-> FALSE, n |-> 0]
EmptyRow == [sub |-> None, st |-> "none", to |-> 0, cancel |-> 0, n |-> 0]

Init ==
  /\ now = 0
  /\ clock = 1
  /\ paddle = [s \in Subs |-> NoSub]
  /\ checkout = [s \in Subs |-> "none"]
  /\ payments = {}
  /\ messages = {}
  /\ row = EmptyRow
  /\ copy = EmptyRow
  /\ goneAt = 0
  /\ wish = [s \in Subs |-> 0]
  /\ takingBack = FALSE
  /\ wrongEnd = FALSE
  /\ strangerEnded = FALSE
  /\ inTime = [s \in Subs |-> FALSE]
  /\ newest = 0

At(s) == IF s = None THEN NoSub ELSE paddle[s]
IsLive(s) == At(s).st \in Live
IsLocked(s) == paddle[s].st \in {"trialing", "active"} /\ (now >= paddle[s].to - 1 \/ paddle[s].owes)
Kept(s) == {p \in payments : p.sub = s /\ ~p.back}

(* Paddle changes a subscription and sends a message with its whole state. *)
Change(s, new) ==
  LET state == [new EXCEPT !.n = clock] IN
  /\ paddle' = [paddle EXCEPT ![s] = state]
  /\ messages' = messages \cup {[sub |-> s, state |-> state]}
  /\ clock' = clock + 1

Pay(s, from) ==
  payments' = payments \cup {[sub |-> s, at |-> now, n |-> clock, from |-> from, to |-> from + MONTH, back |-> FALSE]}

(* ---------- What the Learner does ---------- *)

(* The server makes the checkout and decides on the free days. *)
OpenCheckout(s) ==
  /\ ~deleted
  /\ checkout[s] = "none"
  /\ s = 1 \/ checkout[1] # "none"
  /\ row.st \notin Live
  /\ checkout' = [checkout EXCEPT ![s] =
       IF row.sub = None \/ ~Has("free days are given once") THEN "free" ELSE "at once"]
  /\ UNCHANGED <<now, clock, paddle, payments, messages, row, copy, goneAt, wish, takingBack, wrongEnd, strangerEnded, inTime, newest>>

(* The card form is finished, perhaps much later and in another tab. *)
FinishCheckout(s) ==
  /\ checkout[s] \in {"free", "at once"}
  /\ checkout' = [checkout EXCEPT ![s] = "done"]
  /\ IF checkout[s] = "free"
     THEN /\ Change(s, [NoSub EXCEPT !.st = "trialing", !.from = now, !.to = now + FREE])
          /\ UNCHANGED payments
     ELSE /\ Change(s, [NoSub EXCEPT !.st = "active", !.from = now, !.to = now + MONTH])
          /\ Pay(s, now)
  /\ UNCHANGED <<now, row, copy, goneAt, wish, takingBack, wrongEnd, strangerEnded, inTime, newest>>

(* One tap in Settings. The answer comes when the wish is written down. *)
Cancel ==
  /\ ~deleted /\ row.st \in Live /\ row.cancel = 0 /\ ~takingBack
  /\ clock < MAX_CHANGES
  /\ wish' = [wish EXCEPT ![row.sub] = clock]
  /\ clock' = clock + 1
  /\ row' = IF Has("a cancel is written down before Paddle is asked")
            THEN [row EXCEPT !.cancel = clock] ELSE row
  /\ inTime' = [inTime EXCEPT ![row.sub] = At(row.sub).st \in {"trialing", "active"} /\ ~IsLocked(row.sub)]
  /\ UNCHANGED <<now, paddle, checkout, payments, messages, copy, goneAt, takingBack, wrongEnd, strangerEnded, newest>>

(* "Turn it on again": first at Paddle, then in our row. *)
TakeBackAtPaddle ==
  /\ ~deleted /\ row.sub # None /\ row.cancel # 0 /\ ~takingBack
  /\ clock < MAX_CHANGES
  /\ At(row.sub).st \in {"trialing", "active"} /\ At(row.sub).planned /\ ~IsLocked(row.sub)
  /\ Change(row.sub, [At(row.sub) EXCEPT !.planned = FALSE])
  /\ takingBack' = TRUE
  /\ wish' = [wish EXCEPT ![row.sub] = 0]
  /\ inTime' = [inTime EXCEPT ![row.sub] = FALSE]
  /\ UNCHANGED <<now, checkout, payments, row, copy, goneAt, wrongEnd, strangerEnded, newest>>

TakeBackInRow ==
  /\ takingBack
  /\ takingBack' = FALSE
  /\ row' = [row EXCEPT !.cancel = 0, !.n = IF At(row.sub).planned THEN @ ELSE At(row.sub).n]
  /\ newest' = IF row'.n > newest THEN row'.n ELSE newest
  /\ UNCHANGED <<now, clock, paddle, checkout, payments, messages, copy, goneAt, wish, wrongEnd, strangerEnded, inTime>>

DeleteAccount ==
  /\ ~deleted
  /\ checkout[1] # "none"
  /\ goneAt' = clock
  /\ clock' = clock + 1
  /\ takingBack' = FALSE
  /\ UNCHANGED <<now, paddle, checkout, payments, messages, row, copy, wish, wrongEnd, strangerEnded, inTime, newest>>

(* ---------- What Paddle does on a payment day ---------- *)

IsDue(s) == paddle[s].st \in {"trialing", "active"} /\ now = paddle[s].to
IsAtWork(s) == IsDue(s) \/ paddle[s].owes \/ (paddle[s].st = "past_due" /\ now = paddle[s].to)

Bill(s) ==
  /\ IsDue(s)
  /\ IF paddle[s].planned
     THEN /\ Change(s, [paddle[s] EXCEPT !.st = "ended"])
          /\ UNCHANGED payments
     ELSE /\ Change(s, [paddle[s] EXCEPT !.st = "active", !.from = now, !.to = now + MONTH, !.owes = TRUE])
          /\ UNCHANGED payments
  /\ UNCHANGED <<now, checkout, row, copy, goneAt, wish, takingBack, wrongEnd, strangerEnded, inTime, newest>>

(* Seconds later the card is charged. Paddle has said "active" already, also when the card is refused now. *)
Charge(s) ==
  /\ paddle[s].owes
  /\ \/ /\ paddle' = [paddle EXCEPT ![s].owes = FALSE]
        /\ clock' = clock + 1
        /\ Pay(s, paddle[s].from)
        /\ UNCHANGED messages
     \/ /\ Change(s, [paddle[s] EXCEPT !.st = "past_due", !.owes = FALSE])
        /\ UNCHANGED payments
  /\ UNCHANGED <<now, checkout, row, copy, goneAt, wish, takingBack, wrongEnd, strangerEnded, inTime, newest>>

(* A later try, or a new card, brings the money for the month that was refused. *)
PaidLate(s) ==
  /\ paddle[s].st = "past_due" /\ now < paddle[s].to
  /\ Change(s, [paddle[s] EXCEPT !.st = "active"])
  /\ Pay(s, paddle[s].from)
  /\ UNCHANGED <<now, checkout, row, copy, goneAt, wish, takingBack, wrongEnd, strangerEnded, inTime, newest>>

(* Paddle gives up before the next payment day. *)
GiveUp(s) ==
  /\ paddle[s].st = "past_due" /\ now = paddle[s].to
  /\ Change(s, [paddle[s] EXCEPT !.st = "ended"])
  /\ UNCHANGED <<now, checkout, payments, row, copy, goneAt, wish, takingBack, wrongEnd, strangerEnded, inTime, newest>>

(* ---------- What the server writes ---------- *)

(* The end that a state gives. A refused payment gives the day on which the month should have begun. *)
EndOf(state) ==
  IF state.st = "past_due" /\ Has("a refused payment opens nothing") THEN state.from ELSE state.to

(* Whether a subscription may become the one of the account. *)
MayTake(r, s, state) ==
  \/ r.sub \in {None, s}
  \/ ~Has("one subscription for one account")
  \/ r.st \notin Live /\ (state.st # "trialing" \/ ~Has("free days are given once"))

(*
  What a state writes into the row. `sight` is "message", or for a look "paid" or
  "unpaid": whether the month was paid before the cancel. After a cancel a message
  leaves the end alone, and a look ends an unpaid month where it began.
*)
Written(r, s, state, sight) ==
  LET same == r.sub = s
      cancelled == same /\ r.cancel # 0 /\ state.st = "active"
  IN [sub |-> s, st |-> state.st, n |-> state.n,
      cancel |-> IF same /\ r.cancel # 0 THEN r.cancel ELSE IF state.planned THEN state.n ELSE 0,
      to |-> CASE state.st = "ended" -> r.to
               [] cancelled /\ sight = "message" -> r.to
               [] cancelled /\ sight = "unpaid" -> state.from
               [] OTHER -> EndOf(state)]

Deliver(m) ==
  /\ ~deleted
  /\ MayTake(row, m.sub, m.state)
  /\ row.sub = m.sub /\ Has("the newest message wins") => m.state.n > row.n
  /\ row.sub \notin {None, m.sub} /\ Has("the newest message wins") => m.state.n > row.n
  /\ m.state.st = "ended" => row.sub = m.sub
  /\ row' = Written(row, m.sub, m.state, "message")
  /\ row' # row
  /\ newest' = IF row'.n > newest THEN row'.n ELSE newest
  /\ UNCHANGED <<now, clock, paddle, checkout, payments, messages, copy, goneAt, wish, takingBack, wrongEnd, strangerEnded, inTime>>

(* ---------- The look: one small step at a time, until nothing is left ---------- *)

IsSecond(s) ==
  /\ Has("one subscription for one account")
  /\ row.sub \notin {None, s}
  /\ IsLive(row.sub) \/ (paddle[s].st = "trialing" /\ Has("free days are given once"))

IsGone == deleted /\ Has("a deleted account pays nothing")

(* The payments of a subscription that nobody owed. Of a deleted account that is what our row does not
   know, and what was taken since the last look, because nobody knows the minute of the deletion. *)
Unowed(s) ==
  {p \in Kept(s) :
     \/ IsSecond(s) /\ ~deleted
     \/ IsGone /\ (row.sub # s \/ p.from >= row.to \/ p.at = now)
     \/ /\ row.sub = s /\ row.cancel # 0 /\ p.n > row.cancel
        /\ Has("a payment after a cancel goes back")}

(* A subscription that must end now. A cancel ends it only when a payment came after it or was refused. *)
MustEnd(s) ==
  /\ IsLive(s) /\ ~IsLocked(s)
  /\ \/ IsSecond(s) \/ IsGone
     \/ /\ row.sub = s /\ row.cancel # 0
        /\ paddle[s].st = "past_due" \/ \E p \in payments : p.sub = s /\ p.n > row.cancel

MustPlan(s) ==
  /\ row.sub = s /\ row.cancel # 0 /\ paddle[s].st \in {"trialing", "active"}
  /\ ~paddle[s].planned /\ ~IsLocked(s) /\ ~MustEnd(s)
  /\ Has("a cancel that Paddle refused is asked again") \/ row.cancel = clock - 1

(* A look sees whether the month was paid before the cancel. Only then it moves the end after a cancel. *)
CatchUpTo(s) ==
  Written(row, s, paddle[s],
    IF \E p \in Kept(s) : p.from = paddle[s].from /\ p.n < row.cancel THEN "paid" ELSE "unpaid")

MustCatchUp(s) ==
  /\ ~deleted
  /\ paddle[s].st # "none"
  /\ paddle[s].st = "ended" => row.sub = s
  /\ row.sub \in {None, s} \/ (IsLive(s) /\ ~IsLive(row.sub) /\ row.st \notin Live /\ MayTake(row, s, paddle[s]))
  /\ row.sub = None => IsLive(s)
  /\ CatchUpTo(s) # row

GiveBack(p) ==
  /\ p \in Unowed(p.sub)
  /\ IsLive(p.sub)
  /\ payments' = (payments \ {p}) \cup {[p EXCEPT !.back = TRUE]}
  /\ UNCHANGED <<now, clock, paddle, checkout, messages, row, copy, goneAt, wish, takingBack, wrongEnd, strangerEnded, inTime, newest>>

HasReason(s) ==
  \/ wish[s] # 0 \/ deleted \/ takingBack
  \/ \E o \in Subs \ {s} : IsLive(o) \/ paddle[o].st = "ended"

End(s) ==
  /\ MustEnd(s)
  /\ Has("a payment goes back before its subscription ends") => Unowed(s) = {}
  /\ Has("the row is brought up to date before a subscription ends") => ~MustCatchUp(s)
  /\ Change(s, [paddle[s] EXCEPT !.st = "ended"])
  /\ wrongEnd' = (wrongEnd \/ ~HasReason(s))
  /\ UNCHANGED <<now, checkout, payments, row, copy, goneAt, wish, takingBack, strangerEnded, inTime, newest>>

Plan(s) ==
  /\ MustPlan(s)
  /\ Change(s, [paddle[s] EXCEPT !.planned = TRUE])
  /\ UNCHANGED <<now, checkout, payments, row, copy, goneAt, wish, takingBack, wrongEnd, strangerEnded, inTime, newest>>

CatchUp(s) ==
  /\ MustCatchUp(s)
  /\ row' = CatchUpTo(s)
  /\ newest' = IF row'.n > newest THEN row'.n ELSE newest
  /\ UNCHANGED <<now, clock, paddle, checkout, payments, messages, copy, goneAt, wish, takingBack, wrongEnd, strangerEnded, inTime>>

HasWork ==
  \/ \E s \in Subs : MustEnd(s) \/ MustPlan(s) \/ MustCatchUp(s)
  \/ \E s \in Subs : IsLive(s) /\ Unowed(s) # {}

Look == \E s \in Subs : End(s) \/ Plan(s) \/ CatchUp(s) \/ (\E p \in payments : GiveBack(p))

(* A subscription of an account that our database never knew, such as one of another place. *)
LookAtStranger ==
  /\ ~Has("an unknown account is not a deleted one")
  /\ ~strangerEnded
  /\ strangerEnded' = TRUE
  /\ UNCHANGED <<now, clock, paddle, checkout, payments, messages, row, copy, goneAt, wish, takingBack, wrongEnd, inTime, newest>>

(* A preview works with a copy of the row that is older than ours. *)
CopyRow ==
  /\ ~Has("only one place ends subscriptions")
  /\ copy' = row
  /\ copy' # copy
  /\ UNCHANGED <<now, clock, paddle, checkout, payments, messages, row, goneAt, wish, takingBack, wrongEnd, strangerEnded, inTime, newest>>

LookInOtherPlace(s) ==
  /\ ~Has("only one place ends subscriptions")
  /\ copy.sub = s /\ copy.cancel # 0
  /\ paddle[s].st \in {"trialing", "active"} /\ ~IsLocked(s)
  /\ \E p \in payments : p.sub = s /\ p.n > copy.cancel
  /\ Change(s, [paddle[s] EXCEPT !.st = "ended"])
  /\ wrongEnd' = (wrongEnd \/ ~HasReason(s))
  /\ UNCHANGED <<now, checkout, payments, row, copy, goneAt, wish, takingBack, strangerEnded, inTime, newest>>

(* ---------- Time ---------- *)

IsSettled ==
  /\ ~takingBack
  /\ \A s \in Subs : ~IsAtWork(s)
  /\ Has("the server looks at Paddle by itself") => ~HasWork

Tick ==
  /\ now < MAX_TIME
  /\ ~takingBack
  /\ \A s \in Subs : ~IsAtWork(s)
  /\ ~Has("the server looks at Paddle by itself") \/ ~HasWork
  /\ now' = now + 1
  /\ UNCHANGED <<clock, paddle, checkout, payments, messages, row, copy, goneAt, wish, takingBack, wrongEnd, strangerEnded, inTime, newest>>

Next ==
  \/ \E s \in Subs : OpenCheckout(s) \/ FinishCheckout(s) \/ Bill(s) \/ Charge(s) \/ PaidLate(s) \/ GiveUp(s) \/ LookInOtherPlace(s)
  \/ Cancel \/ TakeBackAtPaddle \/ TakeBackInRow \/ DeleteAccount
  \/ \E m \in messages : Deliver(m)
  \/ (Has("the server looks at Paddle by itself") /\ Look)
  \/ LookAtStranger \/ CopyRow
  \/ Tick

Spec == Init /\ [][Next]_vars

(* ---------- What the app shows ---------- *)

IsOpen ==
  /\ ~deleted
  /\ row.sub # None
  /\ \/ now < row.to
     \/ /\ now = row.to /\ row.st \in {"trialing", "active"} /\ row.cancel = 0
        /\ Has("one hour more while the payment is on its way")

(* ---------- Promises ---------- *)

TypeOK ==
  /\ now \in 0..MAX_TIME
  /\ \A s \in Subs : paddle[s].st \in Live \cup {"none", "ended"}
  /\ \A p \in payments : p.back \in BOOLEAN

(* No payment before the free days are over, and free days only once. *)
FreeDaysAreFree ==
  \A s \in Subs : checkout[s] = "done" /\ paddle[s].st = "trialing" => \A p \in payments : p.sub # s

FreeDaysOnce ==
  IsSettled /\ ~deleted => Cardinality({s \in Subs : paddle[s].st = "trialing"}) <= 1
    /\ \A s \in Subs : paddle[s].st = "trialing" => \A p \in payments : p.back

(* No two payments are kept for the same time. *)
OnePaymentForEachMonth ==
  IsSettled => \A p, q \in payments :
    (p # q /\ ~p.back /\ ~q.back) => (p.to <= q.from \/ q.to <= p.from)

(* While the wish to cancel a subscription stands, no payment that was taken after it is kept. *)
NothingAfterACancel ==
  IsSettled => \A s \in Subs : wish[s] # 0 => \A p \in Kept(s) : p.n < wish[s]

(* A cancel before the last 30 minutes takes nothing at all, so nothing has to go back. *)
CancelInTimeTakesNothing ==
  \A s \in Subs : inTime[s] => \A p \in payments : p.sub = s => p.n < wish[s]

(* What the row knows never becomes older. *)
TheRowNeverGoesBack == row.n >= newest

(* After a deletion no payment is kept that was taken after it. *)
NothingAfterADeletion ==
  (IsSettled /\ deleted) => \A p \in payments : p.back \/ p.n < goneAt

NothingStaysAtPaddle ==
  (IsSettled /\ deleted) => \A s \in Subs : IsLive(s) => IsLocked(s)

(* Who has paid gets in. *)
PaidIsOpen ==
  (IsSettled /\ ~deleted) => \A p \in payments :
    (~p.back /\ p.from <= now /\ now < p.to) => IsOpen

FreeDaysAreOpen ==
  (IsSettled /\ ~deleted /\ row.sub # None /\ At(row.sub).st = "trialing" /\ now < At(row.sub).to) => IsOpen

(* In the hour of a payment nobody is locked out who has not cancelled and was not refused. *)
NoLockInThePaymentHour ==
  \A s \in Subs :
    (~deleted /\ row.sub = s /\ row.cancel = 0 /\ row.n = paddle[s].n /\ IsDue(s)) => IsOpen

(* After a look nobody gets in who has not paid, but for the free days and the hour of the payment. *)
OpenIsPaid ==
  (IsSettled /\ IsOpen) =>
    \/ \E p \in payments : ~p.back /\ p.from <= now /\ now <= p.to
    \/ \E s \in Subs : row.sub = s /\ \E m \in messages : m.sub = s /\ m.state.st = "trialing" /\ now <= m.state.to

NobodyIsEndedByMistake == ~wrongEnd /\ ~strangerEnded

(* ---------- Good endings that must be reachable ---------- *)

NeverTwoMonths == ~\E p, q \in payments : p # q /\ p.sub = q.sub /\ ~p.back /\ ~q.back
NeverGivenBack == ~\E p \in payments : p.back
NeverOnAgain == ~\E s \in Subs : wish[s] = 0 /\ ~deleted /\ (\E m \in messages : m.sub = s /\ m.state.planned) /\ \E p \in payments : p.sub = s /\ ~p.back

=============================================================================
