# Sound Spelling font subset

`noto-sans-sound-spelling-600-normal.woff2` adds the Sound Spelling glyphs that the `@fontsource/noto-sans` latin and latin-ext subsets lack: the combining circumflex (U+0302) and caron (U+030C) are missing from every fontsource subset, so `ɛ̂` and `ɔ̌` would take their tone marks from a system font. Sound Spelling renders at weight 600 (the `soundSm`, `soundMd` and `soundLg` text tokens), so the subset is cut from Noto Sans SemiBold. The face in `../styles.css` limits its `unicode-range` to the vowels `ɔ ə ɛ ʉ` and the four tone marks, because Chromium shapes a base letter and its combining mark as one cluster from a single face; `apps/web/tests/global-css.test.tsx` checks that every Sound Spelling letter and tone mark renders from Noto Sans 600.

- **Source:** `NotoSans/unhinted/ttf/NotoSans-SemiBold.ttf` from <https://github.com/notofonts/latin-greek-cyrillic/releases/download/NotoSans-v2.015/NotoSans-v2.015.zip> (Noto Sans v2.015, the version `@fontsource/noto-sans@5.3.0` ships).
- **Licence:** SIL Open Font License 1.1, copied in [`OFL.txt`](OFL.txt).
- **Command (fonttools 4.69.1 with brotli):**

```sh
pyftsubset NotoSans-SemiBold.ttf --unicodes=U+0254,U+0259,U+025B,U+0289,U+0300-0302,U+030C --flavor=woff2 --output-file=noto-sans-sound-spelling-600-normal.woff2
```
