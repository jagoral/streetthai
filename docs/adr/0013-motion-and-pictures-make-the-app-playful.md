# Motion and pictures make the app playful, and there is no game

StreetThai is calm by its layout ([ADR-0006](0006-one-focus-per-screen.md)) and playful by how it moves. One ball rides the tone strokes with the voice, the words and strokes of a tapped row travel to the next screen, icons act out what they do, and the words of some **Word Sets** have a **Moving Picture**. The fun therefore sits on the pages where a **Learner** already practises. A separate game or video would be one more place to build and to come back to, and it would teach beside the lesson instead of in it.

## Every movement shows something

A movement says which phrase was opened, where the voice is, or what a word means. It plays once for each action, and nothing loops or moves by itself. An icon stays recognisable in every frame and gets no colour of its own. A touch ends or overtakes a movement at once, and with reduced motion the end state is there without it ([chapter 07 §1B](../../internal-docs/product-vision/07-ux-wireframes-and-core-flows.md#b-learn-the-calm-daily-screen-pack-mode-vs-capture-mode-strictly-3-daily-actions)).

Springs come from the hooks of `motion/react` and one-shot movements from CSS. The components of Motion are not used, which keeps the code of the first page small.

The landing page is the exception, because it tells a story to somebody who has not opened the app yet. Its film moves with the scroll and has small springs of its own ([ADR-0002](0002-ui-stack.md)). Two things there move without a touch: the ice falls into the tea, and then the ball rides the first line once, in silence. With reduced motion neither happens.

## A drawing must be read without its word

A **Moving Picture** teaches only when a newcomer names the word from the drawing alone, so each one is tested on people who see no other.

- **The first tap shows the whole meaning.** Few people find the second one, so it only adds a surprise.
- **The one who does the work is the subject.** A duck that lifts an elephant says "strong", not "light".
- **Each extra thing becomes the answer.** A flower turned "walk" into "pass", and a fish turned "sleep" into "dream".
- **The voice says the word once, together with the movement.** Hearing it twice, before and with the picture, felt like a fault.

## Objects and animals, never drawn people

People drawn in code get necks, hands and smiles wrong, so objects or animals tell the scene ([the drawing rules](../../tools/topic-art/README.md)). The mood is bright: a dark scene reads as frightening and not as an adventure.

## A picture of the street holds both themes in one file

The places, the things of the people, the dishes, the days and the gecko ([`tools/street-art`](../../tools/street-art/README.md)) show the same place by day and in the evening. Most shapes stay and change only their colour, so one file holds both themes, and the page chooses with two CSS variables. The first 207 drawings took 462 kB compressed this way and 749 kB with a file for each theme, and a change of the theme loads nothing.

The phone stores all of them at the first install, as it does with every other picture, so each one is there without a signal. In the bundles of the install they cost about 176 kB. Loading them one evening at a time would save less than a second on a slow line, and would need a second store that can go wrong.

A picture is shown from its file. One whose parts must move comes into the page, because nothing can reach the parts of a file.

What a story puts on the wall of the gecko or into a street is a small file of its own that lies over the picture. Inside the picture it would be stored once for each of his moods, and every page would load what it doesn't show.

When it is late in a story, the picture shows its evening on a light page, too. It sets the two variables for itself, so no scene needs a third drawing.
