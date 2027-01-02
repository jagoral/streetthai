# Pictures of Topics and Word Sets

Every picture is drawn in Python and written as SVG, so it stays sharp at every size, costs about 2 KB on the phone and takes its colours from the theme. `apps/web/src/features/topics/pictures/` holds the result: never edit a file there, because `export.py` writes the folder again.

| File | What it is |
|---|---|
| `pictures.py` | The drawings. `TOPICS`, `WORD_SETS` and `WAYS_IN` (the ways in to Phrases: Prices by ear, Answers by ear and Words) name them by id. |
| `one_hand.py` | The pictures in the hand of the moving pictures, such as About me and Street food. Draw every new one there. |
| `cast.py` | Animals and things of the moving pictures, copied as they stand there. |
| `parts.py` | The colours that differ by theme, the four grounds with their floors and shadows, and short names for SVG shapes. |
| `check.py` | The rules a picture must keep. |
| `sheet.py` | Writes `sheet.html`: every picture at the sizes of the app, light and dark. |
| `export.py` | Writes one file per picture, `files.ts` and `colours.css` into the app. |

## Draw the next picture in six steps

1. **Pick one scene that a newcomer names without the title.** One large thing and at most two helpers. Compare the idea with the pictures that exist, so no two have the same outline.
2. **Look at three or more real photos first,** and never trace one. Most mistakes in the first pictures came from drawing a Thai thing from memory.
3. **Write a function in `one_hand.py`** that returns the drawing and its ground. It takes `lo=True` for the small drawing: leave out details, make what stays larger, and keep the same scene. Import it in `pictures.py` and add it to `TOPICS`, `WORD_SETS` or `WAYS_IN` under its id.
4. **Run `python3 check.py`, then `python3 sheet.py`** and open the sheet. Look at 44 px first: a picture that needs 112 px to be understood is not done. Compare it with all the others.
5. **Score it with the `expert-loop` skill:** average 9.0, no score under 8.5, and one reader who has not seen the titles.
6. **Run `python3 export.py`.** It also lists the new file in `files.ts`, so no other code changes. A Topic without a file shows a plain coloured square, and a Word Set shows the sign of Word Sets.

## The hand of the moving pictures

- **One thing happens, slightly impossible, and nobody in it finds that funny:** the ant carries a name badge as large as itself. The joke comes from size, weight or speed.
- **Large round shapes in two tones** that you could cut from paper, before one plain wall and one strip of ground. Nothing stands behind.
- **Take the animal from `cast.py`** before you draw a new one.
- **A dish is the dish of the Food page.** `dish` reads its small drawing from there.

## Every picture keeps these rules

- **One square of 160 x 160 with its ground.** Keep the outer tenth free of anything important, because the app rounds the corners.
- **Four grounds: `blue`, `leaf`, `rose` and `lilac`.** Two Topics that follow each other in the list have different ones.
- **The dark theme is the same place in the evening.** Its ground has a lightness of 20 to 36 and a chroma of at least 15 (CIELAB), so it is never grey, and the main thing keeps nearly its colours of the day. The shadow is a darker tone of the ground.
- **A colour that must change in the dark is a `V('name')` from `THEME`.** Food, clothes and skin keep one colour in both themes.
- **No colour near a tone colour, and nothing shaped like a tone stroke or a red ball,** because these mean something in this app. `check.py` measures the colours.
- **No text, flags, Thai money, royal symbols, alcohol, brands or temples.** The temple of "Out and about" is the one approved exception. Thai money shows the king. A payment code is a few invented blocks that no phone can read.
- **Objects tell the scene, not people.** The owner rejected people drawn this way: necks, hands and smiles look wrong. A name badge and two speech bubbles stand for two people who meet. A picture with a person needs the owner's yes, and no panel score replaces it.
- **No animal stands for a person above words that name people, and no feet point at a head.** Both can insult in Thailand. The three friends of "People" are the one approved exception.
- **Nobody holds a framed portrait before the chest.** So a relative carries the picture of the dead at a funeral in Thailand.
- **Boxing gloves are worn, or they stand. They never hang,** because in Thai that says that somebody stops boxing.
- **Eyes are round and open.** They are shut only when the animal sleeps or is happy (`CAT_ASLEEP`), and never half shut, which looks bored.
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
