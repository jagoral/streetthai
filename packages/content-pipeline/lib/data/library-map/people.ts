/** Who a phrase is said to, and how a Learner addresses them. A native speaker confirms `address`. */
export const people = {
  neighbour: {
    who: "A neighbour",
    address:
      'A family word by age (older or younger sibling, aunt or uncle), or no word for "you" at all.',
  },
  vendor: {
    who: "A food vendor, such as Lek",
    address: "Older sibling, or aunt or uncle for someone your parents' age.",
  },
  friend: { who: "A Thai friend, such as Nat", address: "Their nickname." },
  "new-friend": {
    who: "Someone you have just met",
    address: "Their nickname once you know it. Before that, older sibling when unsure.",
  },
  seller: {
    who: "A market seller",
    address: "Older sibling, or aunt or uncle for someone your parents' age.",
  },
  shop: {
    who: "Shop or rental staff",
    address: 'Usually no word for "you". Older sibling when you need one.',
  },
  attendant: {
    who: "Petrol station staff",
    address: 'Usually no word for "you". Older sibling when you need one.',
  },
  staff: {
    who: "Temple, museum, cafe, massage, hotel or station staff",
    address: 'Usually no word for "you". Older sibling when you need one.',
  },
  stranger: { who: "A stranger", address: "Older sibling when you need to get their attention." },
  driver: { who: "A driver", address: "Older sibling, or uncle or aunt for an older driver." },
  rider: { who: "A delivery rider", address: "Older sibling, even when they look about your age." },
  condo: {
    who: "The condo office, a technician or your landlord",
    address: "Older sibling, also in messages.",
  },
  pharmacist: {
    who: "A pharmacist or a nurse",
    address: 'No word for "you" is needed. Keep every polite particle.',
  },
  trainer: {
    who: "Your Muay Thai trainer",
    address: "The word for teacher, which every trainer is called.",
  },
} as const;
