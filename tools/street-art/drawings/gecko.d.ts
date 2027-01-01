export interface GeckoWish {
  readonly place: string;
  readonly mood: string;
  readonly theme: "light" | "dark";
  readonly size: number;
}

export default function drawGecko(wish: GeckoWish): string;
