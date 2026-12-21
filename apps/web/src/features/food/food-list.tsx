import type { Dish } from "@streetthai/content";
import { Link } from "@tanstack/react-router";
import { AppShell, BodyText } from "../../components/app-shell.tsx";
import { ListRowContent, listRowClassName } from "../../components/list-row.tsx";

export interface FoodListProps {
  dishes: readonly Dish[];
}

/**
 * The Food tab: one soft row per loaded dish, each opening its dish page with the order to show
 * the vendor.
 */
export function FoodList({ dishes }: FoodListProps) {
  return (
    <AppShell title="Food">
      {dishes.length === 0 ? (
        <BodyText>No dishes yet.</BodyText>
      ) : (
        <section aria-labelledby="pick-a-dish" className="flex flex-col gap-2">
          <h2 id="pick-a-dish" className="text-ui-sm text-muted-foreground">
            Pick a dish
          </h2>
          <ul className="flex flex-col gap-2">
            {dishes.map((dish) => (
              <li key={dish.slug}>
                <Link to="/food/$slug" params={{ slug: dish.slug }} className={listRowClassName}>
                  <ListRowContent title={dish.name} />
                </Link>
              </li>
            ))}
          </ul>
        </section>
      )}
    </AppShell>
  );
}
