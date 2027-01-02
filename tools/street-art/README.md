# Pictures of the street

The places, the things of the people, the dishes, the days and the gecko. Every picture is drawn in JavaScript and written as SVG, so it stays sharp at every size, takes 1 to 6 KB on the line and changes with the theme. `apps/web/src/features/street-pictures/pictures/` holds the result: never edit a file there, because `export.ts` writes the folder again and a test compares the two.

```bash
bun tools/street-art/export.ts             # checks every drawing, then writes the folder of the app
bun tools/street-art/sheet.ts stall ride   # writes sheet.html: these drawings, or all, in both themes at their real size
```

| File | What it is |
|---|---|
| `drawings/<group>.js` | The drawings of one group, such as `stall` or `days`. Each gives `names` and `draw({ name, format, theme, width })`, which returns one whole `<svg>`. |
| `drawings/one-hand.js` | What the pictures in one hand are cut from: the four walls, the cast of the moving pictures, and the things that come back, such as the motorbike. |
| `drawings/gecko.js` | The gecko: `draw({ place, size, mood, theme })`. His bones stand in [`gecko-shapes.ts`](../../apps/web/src/features/acts/gecko-shapes.ts), because the page of a talk moves them on his small wall. |
| `drawings/scene.js` | The frame of a place in the street: its wall, its ground, and the shadow under each thing. |
| `drawings/wall.js`, `drawings/gifts.js` | What the story puts on his small wall: the envelope, the suitcase, the oranges and the bags, and what the street brings to the door, such as fans and pots of rice. |
| `drawings/trouble.js` | What the gecko gets into trouble with on *Today*: the empty bag on his tail, and the moth that lives in it a day later. |
| `drawings/floor.js` | What comes and goes on the floor of his wall on *Today*: the tortoise, and the cat on the router. Each stands where its movement begins, and two of them have a still one for less motion. Their parts are placed by the code that moves them ([`acts/floor/`](../../apps/web/src/features/acts/floor/)), so run the export after a change there. |
| `drawings/posed.js` | Writes the places that a moving scene gives its parts into a drawing. |
| `drawings/home.js` | The house of the Learner. Its `empty-table` is moved by [`empty-table.ts`](../../apps/web/src/features/acts/empty-table.ts), and `empty-table-shrug` is the still one for less motion. |
| `drawings/street-things.js` | What the story puts into a street scene, such as the brown box at the corner. |
| `drawings.ts` | The formats with their sizes and largest files, and which group has which format. |
| `check.ts` | The rules that a machine can check. |
| `both-themes.ts` | Makes one file of the light and the dark drawing. |
| `export.ts`, `sheet.ts` | The two commands above. |

The app shows them with [`StreetPicture`](../../apps/web/src/features/street-pictures/street-picture.tsx) and [`Gecko`](../../apps/web/src/features/street-pictures/gecko.tsx). A name or a format that is not drawn does not compile.

## Change or add a picture

1. **Look at three or more real photos first,** and never trace one. Most mistakes come from drawing a Thai thing from memory.
2. **Draw it in `drawings/<group>.js`,** in each format of its group, and add its name to `names`. The first test in `tests/` counts the drawings of each group.
3. **Run `export.ts`.** It writes nothing while a rule is broken, and says which one.
4. **Look at it on the sheet,** at its real size, in both themes, beside the others of its group. When it is new, look at it beside the gecko too.
5. **Ask somebody who doesn't know it "What is this?",** with the thing alone in the picture and a file name that says nothing. Repair what they can't name.
6. **Score it with the `expert-loop` skill:** average 9.0, no score under 8.5.

## One file for both themes

[ADR-0013](../../docs/adr/0013-motion-and-pictures-make-the-app-playful.md#a-picture-of-the-street-holds-both-themes-in-one-file) says why. A shape that both themes have stands once, with both colours in a variable, and a shape that only one theme has is hidden in the other. [`themes.css`](../../apps/web/src/features/street-pictures/pictures/themes.css) sets the two variables that choose, so a picture needs that stylesheet on its page.

## Formats

| Format | Size in px | Where |
|---|---|---|
| `tile` | 164 x 112 | A place in the street, which the page of a talk and *My days* show at every size |
| `round-56`, `round-40` | 56 and 40, a circle | Beside a voice |
| `food-104`, `food-72` | 104 x 88, 72 x 64 | Choosing a dish |
| `small-72`, `small-44` | 72 x 64, 44 x 40 | One day |

A scene is one drawing. The page of a talk moves a camera over it ([`stage-directions.ts`](../../apps/web/src/features/talk-page/stage-directions.ts)), so a thing that moves in the drawing needs a new view there. A small size gets a simpler drawing with larger things where the large one is not clear enough. A day is one drawing, and `small-44` is a closer cut of it. The gecko is `wall`, `wall-small`, `picture` (a circle of 56) or `alone`, in five moods.

## What the story puts there

**A place is as it always is until the story puts something there:**

```tsx
<Gecko place="wall-small" mood="asks" things={["envelope", "oranges"]} />
<StreetPicture name="trips/bus-station" format="tile" things={["bus", "helmet", "box"]} />
```

The picture of a `Place` takes the same `things`. Each thing is one small file in the coordinates of its wall or its tile, and lies over it. So a thing that should stand behind something draws that once more, as the pies do with the helmet. In a street scene the order of `street-things.js` counts, from the back to the front.

On the wall a thing never touches the gecko or the slippers, and brings the knob with it when it hangs there. What the street brings stands on the floor under the lamp, beside the door, and four of them stand in a row, so that somebody can count them. The peg beside the door is always there, and a bag may hang on it. Only what he gets into trouble with (`drawings/trouble.js`) hangs on his tail, and [`gecko-in-trouble.tsx`](../../apps/web/src/features/acts/gecko-in-trouble.tsx) moves it with him.

## Evening

`isEvening` shows a picture of the street as the dark theme does, also on a light page, with everything that the story put there. It needs no file of its own, because the dark drawing already is the same place in the evening. So draw every new scene in a way that its dark side can tell "it is late" on a light page.

`power-out` is a thing of `stall/dinner` and `ride/motorbike` that lies over the whole scene in the evening: a blue night with an opening around the one light that is left. Where the script puts it, the page of the talk is a blue night, too.

## The style

**One hand for every picture, and the moving pictures of words lead.** The gecko alone keeps his own look, which stands below. His wall and everything that the story puts there follow this hand.

- **One sentence, one picture.** An animal does one thing. It is slightly impossible, and the animal looks friendly and does not find it funny: no laughing, no stars. The joke comes from size, weight or speed.
- **Air.** The animal and its thing take about half of the picture. Behind them is one plain wall and one strip of ground, in blue, leaf, rose or lilac, and nothing else.
- **About 30 large, round shapes that you could cut from paper,** in two tones. No outline, no perspective and no beam of light, only one flat ellipse under what stands.
- **The cast comes from the code.** `still` in [`still.ts`](../../apps/web/src/features/words/moving/still.ts) gives one moment of a moving picture as SVG. Take an animal from there before you draw a new one.
- **Eyes are round and open.** They are shut only when the animal sleeps or is happy, and never half shut, which looks bored. The joke comes from what it does.
- **The picture says the same as the sentence.** "I missed my bus" is a bus that leaves, not an animal that rides in it.
- **Only things stand beside words about a person,** because an animal there would be that person. The same goes for an illness.
- **Evening changes the wall, the ground and the lit windows.** Animals and things keep their colours. `inTheme` moves the few that come too close to a tone.
- **A round picture is one thing on one colour,** and the thing fills the circle.
- **A dish of a talk is the dish of the Food page** in its small drawing, which `food.js` reads from there, on its white plate in both themes.
- **A scene of the street shows only things,** never an animal: the same place stands beside the words of everybody. What the story names stands large and apart, because the camera goes close to it.
- **A scene and a day go on outside of their box.** Draw walls and grounds with `wall`, `ground` and `place`, and let what is cut at the top or the bottom run on, because *My days* shows it in a tall place too. In a wide one the top and the bottom 8 of 64 of a day are cut off, so nothing important stands there.

### The gecko and his wall

- **He keeps his look:** his colours, his pale marks, his cream iris, and his own small shadow on the wall.
- **His wall is a plain one,** with one lamp, one door and the slippers of the Learner.
- **His lamp is the one light that you see,** in thin layers that get weaker towards the floor. Nothing there throws a shadow away from it: what stands has one flat ellipse under it, as everywhere.
- **Dark is the same place in the evening.** The things keep their colours.

## The same thing looks the same everywhere

| Who | Their thing, in every picture of them | Their colour |
|---|---|---|
| Ploy, a colleague | pale iced coffee with milk in a tall clear cup, with a flat lid and a coral straw | lilac |
| The cook | the large green and white umbrella over the stall, mended with a patch of pink and white striped towel | rose |
| The driver | a yellow helmet with a light visor in a dark rim, and a red motorbike with a basket and two round mirrors | blue |
| Golf, next door | red boxing gloves with a white cuff and one plaster, that lie or stand | leaf green |
| Mint and Beam, colleagues | a blue mug with mint leaves, and a small cactus in a fish tin | rose for Mint, blue for Beam |
| The landlady | two keys on a ring | lilac |
| The market seller | a scale with a round dial, and pineapples | leaf green |
| A guest at the stall | a plastic stool, and a pink bowl with the chopsticks across its rim | lilac |
| The Learner | purple slippers | turquoise |

The colour is the one behind them in their round picture. Golf's gloves never hang: in Thai, too, hanging up the gloves means that somebody stops boxing. Chopsticks never stand in a bowl, because incense for the dead stands like that. What is Golf's own among the things of others, such as one fan of four, has the same plaster. Golf has a second portrait, `profiles/golf-door`, for as long as nobody knows about the gloves.

## Every picture keeps these rules

- **Never a drawn person,** also no hand, shadow or back of one. Things tell who was there.
- **No colour near a tone colour, no thick coloured stroke with round ends and no round red ball,** because these mean something in this app. `check.ts` measures the colours.
- **No text, flags, Thai money, royal symbols, alcohol, brands, monks or temples.** No animal above words that name people, and no feet point at a head. A picture of food never promises that something is not in a dish.
- **No open food on the floor in front of a door,** because it looks like an offering to the spirits. It stands on a small table.
- **No empty shoes beside water or a railing,** because they look as if somebody had jumped.
- **No moth besides the small one on the gecko's wall,** because for some Thai families a large moth in the house may be a visit from a dead relative.
- **A part that may move later is a group of its own,** drawn around its joint: `<g data-part="umbrella">`.
- **Only `g`, `path`, `rect`, `circle`, `ellipse` and a nested `svg`.** No `id`, `class`, gradient, mask or filter, so a drawing works at every place, also twice on one page.
