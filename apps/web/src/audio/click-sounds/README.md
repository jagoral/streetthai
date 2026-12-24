# Click sound recordings

Two recordings by Josh W. Comeau. Each holds six takes, one per second from 1 s, over within 60 ms and equally loud. `../click-sounds.ts` picks a take at random for each press, never the same twice running.

| File | Sound | Heard on |
| :--- | :--- | :--- |
| `uhk-soft.mp3` | the soft key of a keyboard | a key that plays, stops or moves the practice on |
| `low-thumps.mp3` | a low, short thump | picking an option, such as 1 or 2 |

- **Source:** `assets/` in the npm package `button-sounds@1.0.2` (<https://github.com/joshwcomeau/button-sounds>). The package itself is not a dependency ([ADR-0002](../../../../../docs/adr/0002-ui-stack.md)).
- **Licence:** MIT, copied in [`LICENSE`](LICENSE) and named in each file's own copyright tag.
- **Commands (Python 3 and ffmpeg with libmp3lame).** [`level.py`](level.py) keeps the six presses, drops the releases, makes the takes equally loud and sets the peak:

```sh
python3 level.py <source>/uhk-soft.mp3 -8.5 uhk-soft.mp3
python3 level.py <source>/low-thumps.mp3 -4.5 low-thumps.mp3
```
