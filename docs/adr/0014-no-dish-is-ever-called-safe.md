# The app never lets anybody feel safe about a dish

No text, picture, filter or search in Food says or suggests that a dish is without something. A **Learner** who speaks no Thai cannot check what a cook answers, recipes differ, and sauces and stock hold shrimp, fish or peanuts that no menu names. A warning alone does not repair a page that makes somebody feel safe, so the page itself must not do it.

- **A wish is what the Learner asks for, never a fact about the food.** "No chili" stands under "You ask for", and the plate drops only the chilies. Nothing else that belongs to a dish leaves its picture.
- **Taste, not contents.** The choices are "Not spicy", "Spicy" and "Not fried". There is no choice by meat or ingredient, and no dish is called healthy.
- **The search finds a dish by its name or kind, never by what is in it.** "Shrimp" would list the few dishes that name it, and all others would look free of it ([`dish-search.ts`](../../apps/web/src/features/words/dish-search.ts)).
- **One warning, in the same words everywhere** ([`dish-words.ts`](../../apps/web/src/features/food/dish-words.ts)). It is small and stands after the main content, always in the page and never behind a tap. In the search it stands above the dishes, because there somebody may be looking for an ingredient.
- **No phrase asks what is in a dish, and none about food choices protects from an allergy.** That is the job of **Allergy Cards**, which a native speaker has to check first ([ADR-0009](0009-ai-generated-content-and-preview-audio.md)).

After a change to Food or its search, ask a clean reader who avoids a food: "Which dishes do you believe are safe, and why?" The right answer is none.
