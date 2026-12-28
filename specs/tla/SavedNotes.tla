----------------------------- MODULE SavedNotes -----------------------------
(*
  A tap on Save must survive any close or crash of the app.

  Promise: once a save, a removal or an undo was shown and its note was kept,
  the next start of the app shows it, whenever a tab closes or crashes.

  Governing ADR:
    docs/adr/0008-better-auth-and-rxdb-sync.md

  Covered paths (correspondence targets):
    - apps/web/src/features/saved/saved-notes.ts
        Tap, TapBlocked  = keep, called by write inside the tap
        Newest           = of and left, the first thing that a turn does (Read)
        Drop             = drop, deletes the notes of this tap and of older ones
    - apps/web/src/features/saved/saved-store.ts
        Write            = settle. For a phrase that was removed and saved again it is
                           two writes; a crash between them leaves the note, as here
        CrashAndReopen   = carryOutLeft, in the first load of a new tab
        Fail             = the catch of write, when nobody was told: the note stays
                           (leave). It comes at any moment and for any reason, also on a
                           page that was left and whose code runs on, as in WebKit
    - apps/web/src/lib/in-turn.ts and apps/web/src/router.tsx
        Acquire          = inTurnAcrossTabs, one tab at a time (Web Locks)
    - apps/web/src/db/use-street-thai-db.ts
        code             = whether loadCode succeeds. Without it a tab never takes a
                           turn (DbCodeMissingError), and its notes stay (leave)

  Last confirmed sync commit:
    2774c431a0471737a61037acbb626c7cdeec7f0d

  Bounds (SavedNotes.cfg): two tabs, four taps, two crashes, one phrase.

  One phrase is enough: a note, its write and its deletion never touch another
  phrase, and a removal of several phrases only repeats these steps.

  Assumptions & exclusions:
    - The browser's storage and one write of the Memory Bank are each one
      indivisible step, seen by every tab at once, and survive a close or a
      crash of the app. A phone that loses power may lose either.
    - The browser gives a lock back when its tab is gone.
    - A write that the device refuses is told to the Learner ("Couldn't save")
      and only then takes the note of that tap back, so that the note which it replaced, of
      an earlier visit or another tab, stands again. That, the place in the list, malformed notes and several phrases at once hold on
      the TypeScript code only, in apps/web/tests/sync.verify.test.ts and
      saved-notes.test.ts.
    - A note that the browser refuses to keep ("mem") lasts until its tab closes, so
      such a tap promises nothing after a crash: "promised" is FALSE from there
      until a tap that is noted while no other tab holds such a note.
    - Signing in does not touch the Memory Bank: it belongs to the device.
    - A tap without a note (storage blocked or full) promises nothing, as before
      the notes: "promised" is FALSE from there until a tap that is noted while
      no such tap is left in any tab.
*)

EXTENDS Integers, FiniteSets

CONSTANTS
  TABS, MAX_TAPS, MAX_CRASHES,
  WITHOUT   \* the rules that are taken out, to prove that each one is needed

\* tools/tla/rule-proofs.ts names the promise that breaks without each rule.
Rules == {"a refusal that nobody was told of keeps the note"}

ASSUME WITHOUT \subseteq Rules

Keeps(rule) == rule \notin WITHOUT

Wishes == {"saved", "removed"}
None == [wish |-> "none", tap |-> 0]

VARIABLES
  note,    \* the note of the phrase in the browser's storage, or None
  bank,    \* what the Memory Bank holds
  wanted,  \* the last wish that was shown
  holder,  \* the tabs whose turn it is
  step,    \* per tab: "idle", "asked", "turn", "read", "written"
  held,    \* per tab: the note that its turn works on
  mem,     \* per tab: a note that the browser refused to keep, or None
  code,    \* per tab: whether the code of the database comes in this visit
  promised, \* whether the last wish that was shown had its note
  waits,   \* per tab: whether a refused note waits for the next tap or start
  taps,
  crashes

vars == <<note, bank, wanted, holder, step, held, mem, code, promised, waits, taps, crashes>>

\* What a new start of the app shows: the note first, else the Memory Bank.
Reopened == IF note # None THEN note.wish ELSE bank

Newest(t) == IF mem[t].tap > note.tap THEN mem[t] ELSE note

Init ==
  /\ note = None
  /\ bank \in Wishes
  /\ wanted = bank
  /\ holder = {}
  /\ step = [t \in TABS |-> "idle"]
  /\ held = [t \in TABS |-> None]
  /\ mem = [t \in TABS |-> None]
  /\ code \in [TABS -> BOOLEAN]
  /\ promised = TRUE
  /\ waits = [t \in TABS |-> FALSE]
  /\ taps = 0
  /\ crashes = 0

\* A tap may come at any moment, also while the turn of the same tab runs.
Tap(t, w) ==
  /\ taps < MAX_TAPS
  /\ taps' = taps + 1
  /\ note' = [wish |-> w, tap |-> taps + 1]
  /\ wanted' = w
  /\ promised' = \A o \in TABS \ {t} : mem[o] = None
  /\ mem' = [mem EXCEPT ![t] = None]
  /\ step' = [step EXCEPT ![t] = IF @ = "idle" THEN "asked" ELSE @]
  /\ waits' = [waits EXCEPT ![t] = FALSE]
  /\ UNCHANGED <<bank, holder, held, code, crashes>>

\* The browser refuses: an older note of the phrase goes, and the new one stays in the tab.
TapBlocked(t, w) ==
  /\ taps < MAX_TAPS
  /\ taps' = taps + 1
  /\ note' = None
  /\ wanted' = w
  /\ promised' = FALSE
  /\ mem' = [mem EXCEPT ![t] = [wish |-> w, tap |-> taps + 1]]
  /\ step' = [step EXCEPT ![t] = IF @ = "idle" THEN "asked" ELSE @]
  /\ waits' = [waits EXCEPT ![t] = FALSE]
  /\ UNCHANGED <<bank, holder, held, code, crashes>>

Acquire(t) ==
  /\ step[t] = "asked"
  /\ code[t]
  /\ holder = {}
  /\ holder' = {t}
  /\ step' = [step EXCEPT ![t] = "turn"]
  /\ UNCHANGED <<note, bank, wanted, held, mem, code, promised, waits, taps, crashes>>

Read(t) ==
  /\ step[t] = "turn"
  /\ held' = [held EXCEPT ![t] = Newest(t)]
  /\ step' = [step EXCEPT ![t] = "read"]
  /\ UNCHANGED <<note, bank, wanted, holder, mem, code, promised, waits, taps, crashes>>

\* Without a note another tab has done the work already, and nothing is written.
Write(t) ==
  /\ step[t] = "read"
  /\ bank' = IF held[t] = None THEN bank ELSE held[t].wish
  /\ step' = [step EXCEPT ![t] = "written"]
  /\ UNCHANGED <<note, wanted, holder, held, mem, code, promised, waits, taps, crashes>>

\* The database refuses a tap, or does not even open, and nobody is told. The tab tries no more.
Fail(t) ==
  /\ step[t] \in {"asked", "turn", "read"}
  /\ note' = IF Keeps("a refusal that nobody was told of keeps the note") THEN note ELSE None
  /\ holder' = holder \ {t}
  /\ held' = [held EXCEPT ![t] = None]
  /\ step' = [step EXCEPT ![t] = "idle"]
  /\ waits' = [waits EXCEPT ![t] = TRUE]
  /\ UNCHANGED <<bank, wanted, mem, code, promised, taps, crashes>>

\* The note of a later tap stays, and the tab that wrote it takes a turn of its own.
Drop(t) ==
  /\ step[t] = "written"
  /\ LET left == IF note.tap <= held[t].tap THEN None ELSE note
         own  == IF mem[t].tap <= held[t].tap THEN None ELSE mem[t] IN
     /\ note' = left
     /\ mem' = [mem EXCEPT ![t] = own]
     /\ step' = [step EXCEPT ![t] = IF left = None /\ own = None THEN "idle" ELSE "asked"]
  /\ holder' = holder \ {t}
  /\ held' = [held EXCEPT ![t] = None]
  /\ UNCHANGED <<bank, wanted, code, promised, waits, taps, crashes>>

\* The tab is gone at any step, and a new one starts in its place and asks for a turn. Whether
\* the code of the database comes is open again.
CrashAndReopen(t) ==
  /\ crashes < MAX_CRASHES
  /\ crashes' = crashes + 1
  /\ holder' = holder \ {t}
  /\ held' = [held EXCEPT ![t] = None]
  /\ mem' = [mem EXCEPT ![t] = None]
  /\ step' = [step EXCEPT ![t] = IF note = None THEN "idle" ELSE "asked"]
  /\ \E comes \in BOOLEAN : code' = [code EXCEPT ![t] = comes]
  /\ waits' = [waits EXCEPT ![t] = FALSE]
  /\ UNCHANGED <<note, bank, wanted, promised, taps>>

Next ==
  \E t \in TABS :
    \/ \E w \in Wishes : Tap(t, w) \/ TapBlocked(t, w)
    \/ Acquire(t) \/ Read(t) \/ Write(t) \/ Drop(t) \/ Fail(t)
    \/ CrashAndReopen(t)

Spec == Init /\ [][Next]_vars
        /\ \A t \in TABS : WF_vars(Acquire(t) \/ Read(t) \/ Write(t) \/ Drop(t))

TypeOK ==
  /\ bank \in Wishes
  /\ wanted \in Wishes
  /\ holder \subseteq TABS
  /\ promised \in BOOLEAN
  /\ waits \in [TABS -> BOOLEAN]
  /\ taps \in 0..MAX_TAPS
  /\ crashes \in 0..MAX_CRASHES

OneTurnAtATime == Cardinality(holder) <= 1

\* The promise. It holds in every state, so also in the one in which every tab is gone.
ShownIsThere == promised => Reopened = wanted

\* A wish without a note must not be undone later by an older note of the phrase.
NoOlderNoteOutlivesABlockedTap ==
  \A t \in TABS : mem[t] # None => note = None \/ note.tap > mem[t].tap

\* Every wish reaches the Memory Bank, and no note stays behind, once every tab has the code and none was refused.
NotesReachTheBank ==
  <>[]((\A t \in TABS : code[t] /\ ~waits[t]) =>
         /\ note = None
         /\ \A t \in TABS : mem[t] = None
         /\ promised => bank = wanted)
=============================================================================
