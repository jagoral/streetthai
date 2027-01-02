/** What of the cat can move. Lengths are in the units of its drawing, with its feet on 0 and up below 0. */
export const channels = [
  "rootX",
  "rootY",
  "hipX",
  "hipY",
  "lean",
  "squash",
  "yaw",
  "pitch",
  "tilt",
  "headX",
  "headY",
  "wide",
  "ears",
  "rightX",
  "rightY",
  "rightPin",
  "leftX",
  "leftY",
  "leftPin",
  "tail",
  "curl",
  "puff",
  "lie",
] as const;

export type Channel = (typeof channels)[number];

export type Pose = Readonly<Record<Channel, number>>;

/** The cat stands and looks at you. */
export const standing: Pose = {
  rootX: 0,
  rootY: 0,
  hipX: 0,
  hipY: 0,
  lean: 0,
  squash: 1,
  yaw: 0,
  pitch: 0,
  tilt: 0,
  headX: 0,
  headY: 0,
  wide: 1,
  ears: 0,
  rightX: 12,
  rightY: -13.2,
  rightPin: 0,
  leftX: -12,
  leftY: -13.2,
  leftPin: 0,
  tail: 0,
  curl: 0,
  puff: 1,
  lie: 0,
};

/** Its arms hang down. */
export const armsDown = {
  rightX: standing.rightX,
  rightY: standing.rightY,
  rightPin: 0,
  leftX: standing.leftX,
  leftY: standing.leftY,
  leftPin: 0,
} as const satisfies Partial<Pose>;

/** Its arms lie around a thing in front of its belly. */
export const armsAround = {
  rightX: -4,
  rightY: -13.5,
  rightPin: 0,
  leftX: 4.5,
  leftY: -19.5,
  leftPin: 0,
} as const satisfies Partial<Pose>;

/** Everything but the place where it stands and its arms. */
export const calm = {
  hipX: 0,
  hipY: 0,
  lean: 0,
  squash: 1,
  yaw: 0,
  pitch: 0,
  tilt: 0,
  headX: 0,
  headY: 0,
  wide: 1,
  ears: 0,
  tail: 0,
  curl: 0,
  puff: 1,
  lie: 0,
} as const satisfies Partial<Pose>;
