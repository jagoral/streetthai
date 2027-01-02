# Food pictures

Dishes and drinks as inline SVG, drawn in code. No image files, no generated pictures.

**In the app:** the Food list on a phone shows 30 of them. `python3 app.py`, then `bun fmt`, writes them to `apps/web/src/features/food/pictures/`, one file per dish with the drawings for 88 and 72, and the colours of both themes in `colours.css`. The other screens do not show pictures yet.

- `DISHES` in `app.py` says which drawing belongs to which dish of the app. The drawing must show what the order names: pad thai has shrimp because the order asks for it, and boat noodles use `boat-noodles-pork`, because the order is with pork and the older `boat-noodles` has beef.
- Rad na (`rad-na`) is drawn but not shown: average 8.47, newcomers 7.42. At 72 px its noodles read as onion or squid. The owner took the dish off the list on 27 December 2026.
- Larb moo (`larb`), nam tok moo (`nam-tok`) and pad pak boong (`morning-glory`) are below the bar too (averages 8.83, 8.82 and 8.70; newcomers 8.2, 8.15 and 8.1). They are shown on the owner's word of 25 December 2026.
- Sticky rice (`sticky-rice`), joke (`rice-porridge`) and hoi tod (`hoi-tod`) are below the bar as well (averages 8.79, 8.76 and 8.75; newcomers 8.08, 7.98 and 8.25), on the owner's word of the same day. The bar, an average of 9.0 with no score below 8.5, stays the same for later pictures.
- Sticky rice (`sticky-rice`) and tom yum noodles (`tom-yum-noodles`) were drawn again on 26 December 2026. Five AI judges saw the old and the new drawing side by side, without knowing which was new, and all five chose the new one: sticky rice 7.4 against 6.2, tom yum noodles 7.4 against 5.7. Both are below the bar. These scores come from another panel, so do not compare them with the averages above.
- Som tam (`papaya-salad`) and pad kra pao (`holy-basil`) were drawn again on the same day and compared in the same way. All five judges clearly chose the new ones: som tam 7.6 against 5.1, pad kra pao 8.1 against 6.1. After that the rice of pad kra pao got smaller grains and an edge of its own, which no judge has seen. Both are below the bar and shown on the owner's word of 26 December 2026.
- **No loose piece may look like a nut or a seed that is not in the dish.** On 26 December 2026 two judges took the pale lumps in the mince of pad kra pao for peanuts. New viewers, who did not know the question, then named everything on five plates. So the mince of pad kra pao and larb moo is pink-brown and never tan, the garlic of kana moo krob and pad pak boong is a white clove with a root end, the sauce under those two is brown, and the toasted rice powder of larb moo and nam tok moo is not drawn, because specks read as sesame or peanuts. A picture still never says that a dish is without something.
- **Three plates follow the order on the page of the dish:** pad kra pao, som tam and pad thai (`LIVING` in `app.py`), which has no loose chili and only changes its portions. `python3 app.py` writes each as `<dish>-layers.svg`: `always`, `last-chili`, `more-chili` and, where an order can add one, `fried-egg`. The chilies must lie on top of the rest, and `app.py` stops when they do not. "Less spicy" takes `more-chili` and leaves one chili, because five judges out of five still saw a hot dish in two, and "No chili" takes both, so every loose slice leaves: two people who asked for none took two slices that stayed for a mistake. No layer may take away anything else that belongs to the dish.
- **A dish offers another meat only when its plate is drawn** (`MEATS` in `app.py`, by the names in [`dish-orders.ts`](../../packages/content/lib/data/dish-orders.ts)), because a plate with the wrong meat is a lie. `app.py` writes each as `<dish>-<meat>-layers.svg` with the same layers. The page takes its choices from this list, so a new plate brings its choice along. Only pad kra pao has a choice, as the owner decided on 27 December 2026.
- **An order can change the size of a part** (`PORTIONS` in `app.py`): less rice and more meat on pad kra pao, fewer noodles and more shrimp on pad thai, each with a plate of its own, also together. The part gets smaller or larger and never leaves the plate. A wish that takes something away, such as no fat, changes only the words of the order, because a plate that shows it gone would be a promise.
- **How the meats of pad kra pao stay apart**, from five judges on 27 December 2026: small rough crumbs for mince, because smooth ovals read as beans; bubbled skin and pieces of different sizes for crispy pork, because neat squares read as layer cake; dark slices on a lighter sauce for beef, because long bent strips read as wide noodles and brown on brown runs together; torn, browned pieces for chicken, because curved lines read as fish and even blocks as tofu; and chilies that are whole, thin and have a stem, because short red slices read as tomatoes.
- **The app has no allergy or diet setting yet.** The change that adds one must also hide these pictures when any card or diet is on.
- **Every dish lies on the same white plate, in both themes and on every page** (`PLATE` in `app.py`). On a light page a soft shadow separates the plate from the page.

| File | What it is |
|---|---|
| `drawings/` | The usual version of every dish, light and dark. `python3 export.py` writes them again. |
| `art.py` | `dish_art(name, size, dark, **choices)`: the only function screens need. Also `words(name)` and `tip(name)`. |
| `food.py` | The drawings and both palettes. Change pictures here. |
| `app.py` | Writes the pictures that the app loads. |
| `more.py` | Dishes drawn only for the Food list. They have no choices, words or tips yet, and `dish_art` gives no picture of them with any allergy card, diet or choice. |
| `dishes/` | Newer dishes of the same kind, one file each, with their own colours. |
| `traits.py` | One sentence, up to three traits and one tip per dish. |
| `check.py`, `check_art.py` | The checks. Run both in this folder after any change. |

## Use it

```python
from art import dish_art, words, tip
dish_art('holy-basil', 88, dark=True)
dish_art('holy-basil', 104, True, meat='shrimp', spice='no chili', extras=['a fried egg'])
```

Names: `holy-basil`, `omelette-rice`, `papaya-salad`, `pad-thai`, `grilled-chicken`, `boat-noodles`, `chicken-satay`, `tom-kha`, `tom-yum`, `green-curry`, `panang-curry`, `khao-soi`, `pad-see-ew`, `mango-sticky-rice`, `watermelon-shake`, `mango-smoothie`.

**An empty string is an answer.** It means no true picture exists: an unknown word, a meat not drawn for that dish, or an allergy card or diet that rules the dish out. Show the row without a picture. Never show another dish.

- Holy basil has all eight meats, four spice levels, fried egg and Thai omelette. Other dishes draw their usual meat only.
- With no choices, the picture is the usual version. For holy basil that is minced pork, medium spicy, fried egg, rice. Holy basil always shows rice beside the stir-fry, with the egg or omelette on the rice (owner's decision); `on_rice=False` leaves the rice out.
- Allergy cards hide a dish when its usual recipe has the ingredient, even unseen (oyster sauce, shrimp paste). The table is `USUALLY_HAS` in `art.py`. **The owner and a Thai cook must check it.** It decides only whether a picture shows; it is not allergy advice.

## Sizes and places

| Place | Size |
|---|---|
| Dish list, right edge | 88, or 72 on 360-wide screens |
| Order, right margin above the strokes | 104, or 72 with one allergy card. 120 also fits. |
| Order with several cards, or at 200% text | none |

- Sizes under 76 use a simpler drawing automatically.
- Never on allergy cards, the allergy warning, or the screen shown to the vendor.
- The picture never pushes the phrase, Show the vendor or Play off the screen. If room is short, drop the picture.
- Pictures are `aria-hidden`; the words carry the meaning.

## Words and tips

- List row: sentence, then traits joined with " · ".
- Order screen: the tip sits left of the picture, above "Preview Audio". It has no "Allergy cards" link of its own, because Allergy is at the top right. The tip stays whichever card is ticked; the picture gives way first.
- A tip that lists ingredients names the peanuts and dried shrimp in the picture. When a tip names an ingredient, its card hides the picture. `check_art.py` tests both.
- "Healthy" is not used, because we cannot prove it. We say Light or Lots of vegetables.
- **All sentences, traits and tips need a native check before release.** Also check that "no sugar" stops a vendor adding syrup.
- A tip never replaces an allergy card or the warning.

## Motion

One short act, then stillness. Only `translate`, `scale`, `rotate` and `opacity` move. Words never move. The prototype script is not in this folder; the values below are its values, for the build in the app.

Distances are drawing units (the picture is 200 wide), tuned at 104 px. `reach()` scales them so the movement looks as big at 72 and smaller at 200.

Curves: `OUT` = `cubic-bezier(0.23,1,0.32,1)`, `FALL` = `cubic-bezier(0.5,0,0.9,0.6)`, `RISE` = `cubic-bezier(0.2,0.7,0.4,1)`, `GO` = `cubic-bezier(0.4,0,1,1)`. Heavy things (egg, chicken, new meat, chili, ice, straw) speed up as they fall: that gives them weight. Light food uses OUT.

**A dish opens** the way it is made. Parts start 50 ms apart or less, from 60 ms, and all is still within 1 s.

| Part | What moves | Duration | Curve |
|---|---|---|---|
| Whole picture | scale .94 to 1; fades in over 120 ms | 240 ms | OUT |
| Broth | ripples: scale .8, 1.05, .98, 1; starts at once | 480 ms | RISE, then ease-in-out |
| Noodles | twirl in: turn 70 degrees, scale .72 to 1 | 460 ms | OUT |
| Skewers | slide on one by one, 64 across | 380 ms | OUT |
| Drink | fills the cup from the bottom | 420 ms | OUT |
| Grilled chicken | drops 30 from scale 1.25, bounces 7 | 460 ms | FALL, RISE, FALL |
| Papaya | tossed in: drops 34, turns 50 degrees | 440 ms | FALL, ease-out |
| Mango slices | slide and turn in, 40 across, 38 degrees | 480 ms | OUT |
| Straw | drops 40 last, bounces 8 | 400 ms | FALL, RISE, FALL |
| Spoon, chopsticks | slide in along the handle, 26 and 42 | 340 ms | OUT |
| Other food | drops 26, scale 1.08 to 1 | 340 ms | OUT |
| Egg, omelette, chili, ice | as below; chili 30 ms apart; the dip is 4 | | |

**A word in the order changes.** Only what the word means moves.

| Change | What moves | Duration | Curve |
|---|---|---|---|
| Egg or omelette added | comes down large (scale 1.4, 20 up), lands at 200 ms, spreads to 1.12, settles | 500 ms | FALL, then ease-in-out |
| | yolk wobbles once, from 230 ms | 420 ms | ease-in-out |
| | the rice under it dips 6 on impact, at 200 ms | 260 ms | OUT |
| Egg or omelette removed | lifts 24, grows to 1.12, fades | 220 ms | OUT; fade GO |
| More chili | each new piece falls 36, turns 28 degrees, bounces 6; 55 ms apart | 400 ms | FALL, RISE, FALL |
| Very spicy | meat and basil dip as the last piece lands | 260 ms | OUT |
| Less chili | the pieces that go flick 22 to the side, 14 up, turn 20 degrees and fade | 240 ms | OUT; fade GO |
| Meat | the sauce fades in place; the new pieces drop 28 onto the old meat, which leaves after 240 ms; basil jumps 10 on impact, at 220 ms | 420 ms | FALL, then ease |
| More ice | lid and straw lift 22; two to five white cubes drop 34, 55 ms apart, and sink; as the first one lands (about 310 ms) the drink rises to its new level in 300 ms, `cubic-bezier(0.4,0,0.2,1)`; the lid drops back with a small bounce. The cubes are gone at the end, because the drink is blended | 640 ms; cubes 380 | OUT, FALL, RISE |
| Less ice | the old mound sinks 14 into the drink and fades | 220 ms | OUT; fade GO |

**A tap.** The plate gives to .95 under the finger (120 ms) and returns (200 ms, OUT). The food is tossed once: up 14, the egg up 24 with a 9 degree tilt, then a small squash. 460 ms, 20 ms apart, RISE then FALL.

- The new picture is in place at once and only then moves, so fast taps always end on the right order.
- **Reduced motion:** new parts fade in over 150 ms, removed parts just go, a tap does nothing.
- In the list, pictures do not animate on scroll. The opening plays once, on the order screen.
- `dish_art` writes `data-meat` and `data-spice` on the `<svg>`. The motion needs them. Keep them.
- Leave about 20 px free of words above a drink: the straw drops from there.
- Not tested yet: Safari on an iPhone.

## Next batch (proposal)

Chapter 07 section 3 asks for a top 100. It names iced tea and latte, which we lack. The other choices below are my suggestion. I ordered them by how much they reuse.

| Batch | Dishes | New parts needed |
|---|---|---|
| 1. Mostly built | Fried rice, chicken rice, garlic pork on rice, crispy pork with Chinese broccoli, drunken noodles, glass noodle salad, massaman curry, red curry | rice mound, potato, glass noodles |
| 2. Drinks | Thai iced tea, iced latte, iced lime tea, coconut, orange juice | tall cup with layers, coconut shell |
| 3. Grill and salads | Larb, grilled pork neck, grilled pork skewers, grilled fish, sticky rice | rice basket, whole fish |
| 4. Soups and sweets | Wonton noodles, rice porridge, clear tofu soup, roti with banana, coconut ice cream | wonton, roti, scoop |

Every new dish: find real photos first (look, never trace), draw it, run the checks, then show it to someone who has never eaten it. Pad see ew and panang failed because the photo step was skipped.
