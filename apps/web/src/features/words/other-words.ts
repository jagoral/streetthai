import { remembered } from "./remembered.ts";

/**
 * What else the field "Find a word" looks for, because a Learner may use another English word for the same
 * thing than the app does. Only words with the same meaning stand here, so that nobody learns a wrong one.
 */
export const otherWordsFor = remembered((wanted: string): readonly string[] => {
  const isMeant = (other: string) =>
    other === wanted ||
    (other.length > 2 && `${other}s` === wanted) ||
    (wanted.length >= 5 && other.startsWith(wanted));
  return sameMeaning.flatMap(([others, own]) => (others.some(isMeant) ? own : []));
});

/** Whether the word itself stands there, and not only its beginning. */
export function isOtherWord(word: string): boolean {
  return sameMeaning.some(([others]) => others.includes(word));
}

/** What people look for, and then what the app says, both in small letters without signs. */
const sameMeaning: readonly (readonly [others: readonly string[], own: readonly string[]])[] = [
  [["toilet", "bathroom", "washroom", "loo", "wc"], ["restroom"]],
  [["wifi"], ["wi fi"]],
  [["hi"], ["hello"]],
  [["bye", "goodbye"], ["see you"]],
  [["thanks"], ["thank you"]],
  [["check"], ["bill"]],
  [["cheap", "cheaper", "discount"], ["lower the price"]],
  [["cost"], ["how much"]],
  [["takeaway", "take away", "takeout", "take out"], ["take it to go"]],
  [["tasty", "yummy"], ["delicious"]],
  [["smoothie"], ["shake"]],
  [["prawn"], ["shrimp"]],
  [["cilantro"], ["coriander"]],
  [["veggies"], ["vegetables"]],
  [["ill", "sick", "unwell"], ["feel well"]],
  [["pain", "ache"], ["hurts"]],
  [["slowly"], ["slower"]],
  [["repeat"], ["say that again"]],
  [["reservation"], ["booking"]],
  [["luggage", "baggage", "suitcase"], ["my bag"]],
  [["cab"], ["taxi"]],
  [["bike"], ["bicycle", "motorbike", "scooter"]],
  [
    ["motorcycle", "motorbike"],
    ["motorbike", "scooter"],
  ],
  [["airplane", "aeroplane"], ["plane"]],
  [["gas", "gasoline"], ["petrol"]],
  [["mobile", "cell phone", "cellphone"], ["phone"]],
  [["ac", "aircon"], ["air conditioner"]],
  [["chemist", "drugstore"], ["pharmacy"]],
  [["coke", "soda", "pop"], ["soft drink"]],
  [["package"], ["parcel"]],
  [["store"], ["shop"]],
  [["mum", "mom"], ["mother"]],
  [["dad"], ["father"]],
  [["kid"], ["child"]],
  [["movie"], ["film"]],
  [["soccer"], ["football"]],
  [["vacation"], ["holiday"]],
  [["pants"], ["trousers"]],
  [["color"], ["colour"]],
  [["large"], ["big"]],
  [["pretty"], ["beautiful"]],
  [["scared"], ["afraid"]],
];
