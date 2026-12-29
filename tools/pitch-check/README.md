# Pitch check

The transcript that `content:voice` checks hears no wrong tone. This tool measures the pitch of each new one-syllable clip and compares it with the published words of the same voice. Run it before `content:publish` ([ADR-0009](../../docs/adr/0009-ai-generated-content-and-preview-audio.md)). It spends no credits and needs no key.

## Set it up once in a checkout

It needs `ffmpeg` and one Python package:

```bash
python3 -m venv .content-drafts/venv
.content-drafts/venv/bin/pip install numpy==2.5.5
```

## Run it

| Command | What it does |
|---|---|
| `.content-drafts/venv/bin/python tools/pitch-check/pitch.py <topic> [id...]` | Judges the new one-syllable clips in `.content-drafts/<topic>/`. It ends with an error when one of them needs an ear. |
| `... pitch.py --lines <topic> [id...]` | Prints the pitch of every syllable in longer new lines. It judges nothing. |
| `... pitch.py --published` | Judges the published clips, each against all the others. Run it after a change to the tool. |

The first run downloads the published clips into `.content-drafts/pitch-check/`. After that a run takes a few seconds.

## Read the answer

```text
ok      animals/word-dog male  หมา  rising, sounds rising (99%)  [-1 -2 -4 -5 -5 -5 -4 -3 -1 1 1 0]
```

The numbers are the pitch from the start to the end of the word, in semitones above or below the middle of that voice.

- **`ok`:** the curve looks like the tone of the word.
- **`LISTEN`:** it looks like another tone. That is a reason to listen, not a proof. On 29 December 2026, 394 of 405 published clips had their tone, and a jump of about 12 between two numbers is a mistake of the measurement.
- **`UNMEASURED`:** too little clear pitch, mostly in short words that end in p, t or k. Listen to it.

## What it cannot tell

- **Mid from low.** Both sink alone, so they count as one shape, and an `ok` does not say which of the two it is.
- **A word whose letters and sound differ,** such as ฉัน and เขา, which are said high. Take the tone that people say.
- **Tones inside a line.** A falling tone that stays high before another syllable, or a rising tone that hardly rises there, is normal Thai and needs no new take. An "s", a "p", "t" or "k", or a creaky end can put one odd number into a curve.

A clip that still sounds doubtful waits for the native spot-check.
