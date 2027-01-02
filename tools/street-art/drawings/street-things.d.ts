export interface StreetThingWish {
  readonly scene: string;
  readonly name: string;
  readonly theme: "light" | "dark";
}

declare const streetThings: {
  /** The things of each scene, from the lowest to the top one. */
  readonly names: Readonly<Record<string, readonly string[]>>;
  readonly draw: (wish: StreetThingWish) => string;
};

export default streetThings;
