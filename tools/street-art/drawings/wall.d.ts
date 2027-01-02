export interface WallThingWish {
  readonly name: string;
  readonly theme: "light" | "dark";
}

declare const wall: {
  readonly names: readonly string[];
  readonly draw: (wish: WallThingWish) => string;
};

export default wall;
