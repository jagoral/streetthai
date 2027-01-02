import { PlaceHeader, PlacePage } from "./place-parts.tsx";

export interface SoonPageProps {
  title: string;
  /** What will stand here. */
  children: string;
}

/** One of the three places before it is built. */
export function SoonPage({ title, children }: SoonPageProps) {
  return (
    <PlacePage>
      <div className="lg:mx-auto lg:max-w-160 lg:pt-4">
        <PlaceHeader title={title} />
        <p className="pt-2 text-ui-lead text-pretty text-muted-foreground">{children}</p>
      </div>
    </PlacePage>
  );
}
