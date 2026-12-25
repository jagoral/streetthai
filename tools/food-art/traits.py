"""What a newcomer gets, per dish: one plain sentence and at most three traits. Traits describe the usual stall version, never health claims.
Vocabulary (fixed): Protein: High protein | Body: Light, Filling, Rich | Cooking: Fried, Grilled | Plants: Lots of vegetables | Taste: Sweet, Sour | Heat: Not spicy, Can be spicy, Spicy"""
WORDS=['High protein','Light','Filling','Rich','Fried','Grilled','Lots of vegetables','Sweet','Sour','Not spicy','Can be spicy','Spicy','Rice separate','Dessert']
DISH={
 'basil':('Minced pork, basil, egg, rice',['High protein','Rich','Spicy']),
 'omelette':('Crispy omelette on plain rice',['Filling','Fried','Not spicy']),
 'papaya':('Green papaya, peanuts, shrimp',['Lots of vegetables','Sour','Spicy']),
 'padthai':('Noodles, tofu, egg, peanuts',['Filling','Sweet','Not spicy']),
 'chicken':('Sliced chicken, only the dip is spicy',['High protein','Grilled']),
 'noodle':('Beef noodle soup with meatballs',['Filling','Rich','Can be spicy']),
 'satay':('Grilled chicken sticks, peanut sauce',['High protein','Grilled','Not spicy']),
 'tomkha':('Coconut soup, chicken, mushrooms',['Rich','Sour','Can be spicy']),
 'tomyum':('Hot and sour soup with shrimp',['High protein','Sour','Spicy']),
 'panang':('Pork in thick coconut red curry',['Rich','Can be spicy','Rice separate']),
 'khaosoi':('Curry noodle soup, chicken leg',['Filling','Rich','Can be spicy']),
 'padseeew':('Wide noodles, pork, egg, greens',['Filling','Rich','Not spicy']),
 'curry':('Chicken in green coconut curry',['Rich','Spicy','Rice separate']),
 'stickyrice':('Ripe mango, sweet coconut rice',['Dessert','Filling','Sweet']),
 'mangoshake':('Fresh mango blended with ice',['Light','Sweet']),
 'shake':('Fresh fruit blended with ice',['Light','Sweet'])}
assert all(t in WORDS for _,T in DISH.values() for t in T) and all(len(T)<4 for _,T in DISH.values())
# One local tip per dish: what stalls usually do that a newcomer does not expect. (text, the order choice or card that answers it, or None).
# Content must pass the native check before release; a tip never replaces an allergy card or the allergy warning.
TIP={
 'basil':('Usually cooked spicy, with oyster sauce, soy sauce and fish sauce.','allergy cards'),
 'omelette':('The egg is usually seasoned with fish sauce or soy sauce.','allergy cards'),
 'papaya':('Usually very spicy, with peanuts, long beans, dried shrimp and fish sauce.','allergy cards'),
 'padthai':('Usually has peanuts, egg, tofu and fish sauce, often dried shrimp mixed in too.','allergy cards'),
 'chicken':('Usually only the dip is spicy. Sticky rice is ordered separately.',None),
 'noodle':('The dark broth is often made with pork or beef blood.',None),
 'satay':('The sauce is made with peanuts.','allergy cards'),
 'tomkha':('Leave the woody slices, stalks and tough leaves in the bowl.',None),
 'tomyum':('Leave the stalks and tough leaves in the bowl. The creamy kind usually has milk.','allergy cards'),
 'curry':('The curry paste usually has shrimp paste in it. Rice is ordered separately.','allergy cards'),
 'panang':('The curry paste usually has shrimp paste in it, sometimes peanuts too.','allergy cards'),
 'khaosoi':('Mix in the pickled greens, shallots and lime. They often come on the side.',None),
 'padseeew':('Season it yourself: chili, vinegar and sugar are usually on the table.',None),
 'stickyrice':('The coconut cream is a little salty. It is meant to be.',None),
 'shake':('Usually made with added syrup or sugar, even with ripe fruit.','no sugar'),
 'mangoshake':('Usually made with added syrup or sugar, even with ripe fruit.','no sugar')}
assert set(TIP)==set(DISH) and all(len(t)<=84 for t,_ in TIP.values())
