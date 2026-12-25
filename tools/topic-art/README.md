# Pictures of Topics and Word Sets

Every picture is drawn in Python and written as SVG, so it stays sharp at every size, costs about 2 KB on the phone and takes its colours from the theme. `apps/web/src/features/topics/pictures/` holds the result: never edit a file there, because `export.py` writes the folder again.

| File | What it is |
|---|---|
| `pictures.py` | The drawings. `TOPICS` and `WORD_SETS` name them by id. |
| `parts.py` | The colours that differ by theme, the four grounds and short names for SVG shapes. |
| `check.py` | The rules a picture must keep. |
| `sheet.py` | Writes `sheet.html`: every picture at the sizes of the app, light and dark. |
| `export.py` | Writes one file per Topic, `files.ts` and `colours.css` into the app. |

## Draw the next picture in six steps

1. **Pick one scene that a newcomer names without the title.** One large thing, or one person doing one thing, and at most one helper. Compare the idea with the pictures that exist, so no two have the same outline.
2. **Look at three or more real photos first,** and never trace one. Most mistakes in the first pictures came from drawing a Thai thing from memory.
3. **Write a function in `pictures.py`** that returns the drawing and its ground. It takes `lo=True` for the small drawing: leave out details, make what stays larger, and keep the same scene. Add it to `TOPICS` or `WORD_SETS` under its id.
4. **Run `python3 check.py`, then `python3 sheet.py`** and open the sheet. Look at 44 px first: a picture that needs 112 px to be understood is not done. Compare it with all the others.
5. **Score it with the `expert-loop` skill:** average 9.0, no score under 8.5, and one reader who has not seen the titles.
6. **Run `python3 export.py`.** It also lists the new file in `files.ts`, so no other code changes. A Topic without a file shows a plain coloured square. Pictures in `WORD_SETS` stay here until the app has a screen of Word Sets.

## Every picture keeps these rules

- **One square of 160 x 160 with its ground.** Keep the outer tenth free of anything important, because the app rounds the corners.
- **Four grounds: `blue`, `leaf`, `rose` and `lilac`.** Two Topics that follow each other in the list have different ones.
- **A colour that must change in the dark is a `V('name')` from `THEME`.** Food, clothes and skin keep one colour in both themes.
- **No colour near a tone colour, and nothing shaped like a tone stroke or a red ball,** because these mean something in this app. `check.py` measures the colours.
- **No text, flags, Thai money, royal symbols, alcohol or brands.** Thai money shows the king. A payment code is a few invented blocks that no phone can read.
- **People have a simple face and true proportions.** A hand is about 80% as tall as the face. No picture settles the age or the gender of somebody the stories leave open.
- **Small files:** `apps/web/tests/precache-size.test.ts` sets the largest size of a picture, both drawings together, and `check.py` tells you before the build. The small drawing has at most 45 shapes.

## The app picks the drawing by the place

| Place | Size and corner | Drawing |
|---|---|---|
| List on a desktop | 44, 12 | small |
| List on a phone, Home on a desktop | 56, 16 | small |
| Home on a phone | 80, 20; on a tall phone 112, 28; held sideways 56, 16 | large |
| Page on a phone | 112, 28 | large |
| Page on a desktop | 160, 32 | large |

The picture has no words for a screen reader, because the title beside it says the same. When text is very large the list on a phone leaves the picture out, so the title keeps its room.
