---------------------------- MODULE Entitlements ----------------------------
(*
  Formal state-machine model of StreetThai Entitlement lifecycle and
  monotonic Offline Allowance.

  Governing ADR:
    docs/adr/0012-entitlements-and-paddle-checkout.md

  Covered paths (correspondence targets):
    - packages/entitlements/ (pure Entitlement reducer & Drizzle schema; TOM-94)
    - packages/api/ (POST /api/v1/webhooks/paddle, GET /api/v1/learner/entitlement; TOM-94)
    - packages/db/ (RxDB Entitlement cache & monotonic highWaterAt evaluator; TOM-95)

  Last confirmed sync commit:
    d374d4e6b01df0e414e6d7becad9cfa3d03bba47

  Scaled model bounds (Entitlements.cfg):
    - PASS_DURATION = 2        (production: 90 days)
    - MAX_BANKED_DURATION = 5  (production: 365 days; 2*PASS < MAX_BANKED < 3*PASS exercises stacking and cap)
    - SUB_DURATIONS = {1, 3}   (production: 30d Monthly < 90d Pass, 365d Annual > 90d Pass)
    - OFFLINE_ALLOWANCE = 1    (production: 7 days)
    - MAX_PASS_TXNS = 3        (enough distinct Thailand Pass purchases to stack past the cap and refund)
    - MAX_TIME = 5             (covers purchase, stacking, expiry, Offline Allowance window, and post-cutoff rollback)

  Symmetry & state-space abstractions:
    - Thailand Pass transactions are identical in duration, so pending, processed,
      and refunded transactions are tracked by canonical counters rather than labeled
      IDs; duplicate webhook retries and out-of-order deliveries remain modeled.
    - Untrusted device clock steps model forward ticks past highWaterAt and worst-case
      rollback to epoch 0 (any intermediate rollback t <= highWaterAt is dominated by 0).
    - Expired or refund-clamped free states canonicalize expiresAt to 0 (equivalent to
      expiresAt <= serverNow with status = "free").

  Assumptions & exclusions:
    - Models a single Learner's Entitlement row and one offline-capable device.
    - Paddle webhook HMAC verification and DB transaction atomicity are assumed
      by the API boundary; only accepted, authenticated deliveries enter the reducer.
    - Multi-device concurrent offline caches are excluded (each device maintains
      its own monotonic highWaterAt and reconciles to server truth on reconnect).
    - Opt-in 7-day no-card trial (TOM-75) and Early Access deferred-start pass
      are out of scope for Gate 3 (ADR-0012).
    - Two rules hold on the TypeScript code only, in
      packages/entitlements/tests/entitlements.verify.test.ts: the app sells an
      extension only while all 90 days fit under the cap (the server grants any
      paid pass, so PurchaseThailandPass stays unguarded), and passEndedAt keeps
      the end of the last Thailand Pass without ever granting access.
*)

EXTENDS Integers

CONSTANTS
  PASS_DURATION,
  MAX_BANKED_DURATION,
  SUB_DURATIONS,
  OFFLINE_ALLOWANCE,
  MAX_PASS_TXNS,
  MAX_TIME

ASSUME PASS_DURATION \in Nat \ {0}
ASSUME MAX_BANKED_DURATION >= PASS_DURATION
ASSUME OFFLINE_ALLOWANCE \in Nat \ {0}
ASSUME MAX_PASS_TXNS \in Nat \ {0}
ASSUME MAX_TIME \in Nat \ {0}
ASSUME \A d \in SUB_DURATIONS : d \in 1..MAX_BANKED_DURATION

Statuses == {"free", "thailand_pass", "subscription"}
PassCountDomain == 0..MAX_PASS_TXNS
TimeDomain == 0..MAX_TIME
ExpiryDomain == 0..(MAX_TIME + MAX_BANKED_DURATION)

Max(a, b) == IF a >= b THEN a ELSE b
Min(a, b) == IF a <= b THEN a ELSE b
Max3(a, b, c) == Max(a, Max(b, c))

VARIABLES
  serverNow,
  status,
  expiresAt,
  pendingPasses,
  processedPasses,
  refundedPasses,
  subPending,
  subActiveInPaddle,
  hasEverSubscribed,
  concurrentAnomaly,
  isOnline,
  deviceNow,
  cachedStatus,
  cachedExpiresAt,
  highWaterAt

serverVars == <<
  serverNow,
  status,
  expiresAt,
  pendingPasses,
  processedPasses,
  refundedPasses,
  subPending,
  subActiveInPaddle,
  hasEverSubscribed,
  concurrentAnomaly
>>

clientVars == <<
  isOnline,
  deviceNow,
  cachedStatus,
  cachedExpiresAt,
  highWaterAt
>>

vars == <<serverVars, clientVars>>

EffectiveServerStatus ==
  IF status # "free" /\ serverNow < expiresAt THEN status ELSE "free"

EffectiveServerExpiresAt ==
  IF status # "free" /\ serverNow < expiresAt THEN expiresAt ELSE 0

ServerHasPaidAccess ==
  EffectiveServerStatus # "free"

EffectiveDeviceNow ==
  Max(deviceNow, highWaterAt)

OfflineHasPaidAccess ==
  cachedStatus \in {"thailand_pass", "subscription"}
  /\ EffectiveDeviceNow < cachedExpiresAt + OFFLINE_ALLOWANCE

ClientHasPaidAccess ==
  IF isOnline
  THEN cachedStatus \in {"thailand_pass", "subscription"} /\ serverNow < cachedExpiresAt
  ELSE OfflineHasPaidAccess

Init ==
  /\ serverNow = 0
  /\ status = "free"
  /\ expiresAt = 0
  /\ pendingPasses = 0
  /\ processedPasses = 0
  /\ refundedPasses = 0
  /\ subPending = FALSE
  /\ subActiveInPaddle = FALSE
  /\ hasEverSubscribed = FALSE
  /\ concurrentAnomaly = FALSE
  /\ isOnline = TRUE
  /\ deviceNow = 0
  /\ cachedStatus = "free"
  /\ cachedExpiresAt = 0
  /\ highWaterAt = 0

(* Learner completes Paddle checkout for a one-time 90-Day Thailand Pass; webhook is in flight. *)
PurchaseThailandPass ==
  /\ pendingPasses + processedPasses < MAX_PASS_TXNS
  /\ pendingPasses' = pendingPasses + 1
  /\ UNCHANGED <<
       serverNow, status, expiresAt, processedPasses, refundedPasses,
       subPending, subActiveInPaddle, hasEverSubscribed,
       concurrentAnomaly, clientVars
     >>

(* Server processes Paddle transaction.completed webhook for a Thailand Pass. *)
ActivateThailandPass ==
  /\ pendingPasses > 0
  /\ pendingPasses' = pendingPasses - 1
  /\ processedPasses' = processedPasses + 1
  /\ IF status = "subscription" /\ serverNow < expiresAt
     THEN
       /\ concurrentAnomaly' = TRUE
       /\ expiresAt' = Max(expiresAt, serverNow + PASS_DURATION)
       /\ status' = IF subActiveInPaddle THEN "subscription" ELSE "thailand_pass"
     ELSE
       /\ concurrentAnomaly' = concurrentAnomaly
       /\ expiresAt' = Min(serverNow + MAX_BANKED_DURATION, Max(serverNow, expiresAt) + PASS_DURATION)
       /\ status' = "thailand_pass"
  /\ UNCHANGED <<
       serverNow, refundedPasses,
       subPending, subActiveInPaddle, hasEverSubscribed, clientVars
     >>

(* Paddle retries a webhook for an already-processed Thailand Pass transaction_id (idempotent no-op). *)
RetryPassWebhook ==
  /\ processedPasses > 0
  /\ UNCHANGED vars

(* Server processes Paddle adjustment/refund webhook for a processed Thailand Pass. *)
RefundThailandPass ==
  /\ refundedPasses < processedPasses
  /\ refundedPasses' = refundedPasses + 1
  /\ IF expiresAt > serverNow
     THEN
       LET reduced == Max(serverNow, expiresAt - PASS_DURATION)
       IN
         IF reduced > serverNow
         THEN
           /\ expiresAt' = reduced
           /\ status' = status
         ELSE
           /\ expiresAt' = 0
           /\ status' = "free"
     ELSE
       /\ expiresAt' = 0
       /\ status' = "free"
  /\ UNCHANGED <<
       serverNow, pendingPasses, processedPasses,
       subPending, subActiveInPaddle, hasEverSubscribed, concurrentAnomaly, clientVars
     >>

(* Learner completes Paddle checkout for a Monthly or Annual Subscription; webhook is in flight. *)
PurchaseSubscription ==
  /\ ~subPending
  /\ ~subActiveInPaddle
  /\ subPending' = TRUE
  /\ hasEverSubscribed' = TRUE
  /\ UNCHANGED <<
       serverNow, status, expiresAt,
       pendingPasses, processedPasses, refundedPasses,
       subActiveInPaddle, concurrentAnomaly, clientVars
     >>

(* Server processes Paddle subscription.activated webhook. *)
ActivateSubscription(d) ==
  /\ subPending
  /\ subPending' = FALSE
  /\ subActiveInPaddle' = TRUE
  /\ concurrentAnomaly' = IF status = "thailand_pass" /\ serverNow < expiresAt THEN TRUE ELSE concurrentAnomaly
  /\ expiresAt' = Max(expiresAt, serverNow + d)
  /\ status' = "subscription"
  /\ UNCHANGED <<
       serverNow, pendingPasses, processedPasses,
       refundedPasses, hasEverSubscribed, clientVars
     >>

(* Server processes Paddle subscription.updated renewal webhook (only for active Subscriptions). *)
RenewSubscription(d) ==
  /\ subActiveInPaddle
  /\ concurrentAnomaly' = IF status = "thailand_pass" /\ serverNow < expiresAt THEN TRUE ELSE concurrentAnomaly
  /\ expiresAt' = Max(expiresAt, serverNow + d)
  /\ status' = "subscription"
  /\ UNCHANGED <<
       serverNow, pendingPasses, processedPasses,
       refundedPasses, subPending, subActiveInPaddle, hasEverSubscribed,
       clientVars
     >>

(* Server processes Paddle subscription.canceled webhook; preserves paid period until expiresAt. *)
CancelSubscription ==
  /\ subActiveInPaddle
  /\ subActiveInPaddle' = FALSE
  /\ UNCHANGED <<
       serverNow, status, expiresAt,
       pendingPasses, processedPasses, refundedPasses,
       subPending, hasEverSubscribed, concurrentAnomaly, clientVars
     >>

(* Out-of-order subscription webhook with occurred_at < watermark is ignored without regressing state. *)
DeliverStaleWebhook ==
  /\ hasEverSubscribed
  /\ UNCHANGED vars

(* Authoritative server wall-clock ticks forward by one unit; expires access when serverNow' >= expiresAt. *)
AdvanceServerTime ==
  /\ serverNow < MAX_TIME
  /\ serverNow' = serverNow + 1
  /\ IF serverNow + 1 < expiresAt
     THEN
       /\ status' = status
       /\ expiresAt' = expiresAt
     ELSE
       /\ status' = "free"
       /\ expiresAt' = 0
  /\ UNCHANGED <<
       pendingPasses, processedPasses, refundedPasses,
       subPending, subActiveInPaddle, hasEverSubscribed,
       concurrentAnomaly, clientVars
     >>

(* Device loses connectivity and falls back to RxDB snapshot + Offline Allowance. *)
GoOffline ==
  /\ isOnline
  /\ isOnline' = FALSE
  /\ UNCHANGED <<serverVars, deviceNow, cachedStatus, cachedExpiresAt, highWaterAt>>

(* Device connects or polls GET /api/v1/learner/entitlement, reconciling immediately to server truth. *)
SyncWithServer ==
  /\ isOnline' = TRUE
  /\ cachedStatus' = EffectiveServerStatus
  /\ cachedExpiresAt' = EffectiveServerExpiresAt
  /\ highWaterAt' = Max3(highWaterAt, serverNow, deviceNow)
  /\ UNCHANGED <<serverVars, deviceNow>>

(* Device clock advances by one unit past highWaterAt. *)
DeviceClockAdvance ==
  /\ highWaterAt < MAX_TIME
  /\ deviceNow' = highWaterAt + 1
  /\ highWaterAt' = highWaterAt + 1
  /\ UNCHANGED <<serverVars, isOnline, cachedStatus, cachedExpiresAt>>

(* Untrusted device clock rolls backward to epoch 0; monotonic highWaterAt never decreases. *)
DeviceClockRollback ==
  /\ deviceNow > 0
  /\ deviceNow' = 0
  /\ highWaterAt' = Max(highWaterAt, 0)
  /\ UNCHANGED <<serverVars, isOnline, cachedStatus, cachedExpiresAt>>

Next ==
  \/ PurchaseThailandPass
  \/ ActivateThailandPass
  \/ RetryPassWebhook
  \/ RefundThailandPass
  \/ PurchaseSubscription
  \/ \E d \in SUB_DURATIONS : ActivateSubscription(d)
  \/ \E d \in SUB_DURATIONS : RenewSubscription(d)
  \/ CancelSubscription
  \/ DeliverStaleWebhook
  \/ AdvanceServerTime
  \/ GoOffline
  \/ SyncWithServer
  \/ DeviceClockAdvance
  \/ DeviceClockRollback

Spec == Init /\ [][Next]_vars

(* ---------- Safety Invariants ---------- *)

TypeOK ==
  /\ serverNow \in TimeDomain
  /\ status \in Statuses
  /\ expiresAt \in ExpiryDomain
  /\ pendingPasses \in PassCountDomain
  /\ processedPasses \in PassCountDomain
  /\ refundedPasses \in PassCountDomain
  /\ pendingPasses + processedPasses <= MAX_PASS_TXNS
  /\ refundedPasses <= processedPasses
  /\ subPending \in BOOLEAN
  /\ subActiveInPaddle \in BOOLEAN
  /\ hasEverSubscribed \in BOOLEAN
  /\ concurrentAnomaly \in BOOLEAN
  /\ isOnline \in BOOLEAN
  /\ deviceNow \in TimeDomain
  /\ cachedStatus \in Statuses
  /\ cachedExpiresAt \in ExpiryDomain
  /\ highWaterAt \in TimeDomain

BankedDaysCapped ==
  expiresAt <= serverNow + MAX_BANKED_DURATION

FreeIffZeroExpiry ==
  (status = "free") <=> (expiresAt = 0)

NoFreeWithFutureExpiry ==
  status = "free" => expiresAt <= serverNow

PassOnlyNeverSubscribes ==
  ~hasEverSubscribed => (status # "subscription" /\ ~subActiveInPaddle)

OfflineAllowanceBounded ==
  OfflineHasPaidAccess =>
    /\ cachedStatus \in {"thailand_pass", "subscription"}
    /\ EffectiveDeviceNow < cachedExpiresAt + OFFLINE_ALLOWANCE

(* ---------- Action Properties ---------- *)

PassNeverAutoRenews ==
  [][(~hasEverSubscribed /\ processedPasses' = processedPasses) => expiresAt' <= expiresAt]_vars

HighWaterMonotonic ==
  [][highWaterAt' >= highWaterAt]_vars

ClockRollbackCannotReviveOfflineAccess ==
  [][(~isOnline /\ ~isOnline' /\ ~OfflineHasPaidAccess) => ~OfflineHasPaidAccess']_vars

ConcurrentConflictPreservesExpiry ==
  [][
    (
      (status = "thailand_pass" /\ serverNow < expiresAt /\ status' = "subscription")
      \/ (status = "subscription" /\ serverNow < expiresAt /\ processedPasses' > processedPasses)
    )
    => (expiresAt' >= expiresAt /\ concurrentAnomaly')
  ]_vars

RefundClampsToNowAndNeverExtends ==
  [][
    (refundedPasses' > refundedPasses)
    =>
      /\ expiresAt' <= expiresAt
      /\ (expiresAt > serverNow + PASS_DURATION => expiresAt' = expiresAt - PASS_DURATION)
      /\ (expiresAt <= serverNow + PASS_DURATION => (status' = "free" /\ expiresAt' = 0))
  ]_vars

ReconnectReconcilesToServerTruth ==
  [][SyncWithServer => (ClientHasPaidAccess' <=> ServerHasPaidAccess')]_vars

=============================================================================
