# Sound Spelling font subset

`noto-sans-sound-spelling-600-normal.woff2` holds the Sound Spelling letters that the `@fontsource/noto-sans` latin file lacks: the vowels `ɔ ə ɛ ʉ`, the four tone marks, and `ě ǎ ǐ ǒ ǔ`. The combining circumflex (U+0302) and caron (U+030C) are missing from every fontsource file, so `ɛ̂` and `ɔ̌` would take their tone marks from a system font. The five letters with a caron are in the 60 kB latin-ext file, which a page would load for them alone.

Sound Spelling renders at weight 600 (the `soundSm`, `soundMd` and `soundLg` text tokens), so the file is cut from Noto Sans SemiBold. Chromium shapes a base letter and its combining mark as one cluster from a single face, so the vowels and the marks stand in one file.

Each face in `../styles.css` has a `unicode-range`, and the ranges of the cut file and of latin-ext share no letter. A browser loads a file only for a letter in its range, so latin-ext comes only for a name such as `Łukasz`. The files `latin-ext-400.css` and the like of `@fontsource` have no range, and a page loads them for every text: import `400.css`, or write the face with its range. `apps/web/tests/global-css.test.tsx` checks that every letter of the rules and of the library renders from Noto Sans 600 without latin-ext, so a new letter in the library makes it fail.

- **Source:** `NotoSans/unhinted/ttf/NotoSans-SemiBold.ttf` from <https://github.com/notofonts/latin-greek-cyrillic/releases/download/NotoSans-v2.015/NotoSans-v2.015.zip> (Noto Sans v2.015, the version `@fontsource/noto-sans@5.3.0` ships).
- **Licence:** SIL Open Font License 1.1, copied in [`OFL.txt`](OFL.txt).
- **Command (fonttools 4.69.1 with brotli):**

```sh
pyftsubset NotoSans-SemiBold.ttf --unicodes=U+011B,U+01CE,U+01D0,U+01D2,U+01D4,U+0254,U+0259,U+025B,U+0289,U+0300-0302,U+030C --flavor=woff2 --output-file=noto-sans-sound-spelling-600-normal.woff2
```
