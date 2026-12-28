import type { OrderChange } from "@streetthai/content";
import { moveWithArrows } from "./arrow-focus.ts";
import { WishButton } from "./wish-button.tsx";

export interface AddToOrderProps {
  readonly changes: readonly OrderChange[];
  readonly chosen: readonly OrderChange[];
  readonly onToggle: (change: OrderChange) => void;
}

/** What somebody can ask for. A press adds it to the plate, and a second press takes the same thing back. The arrow keys move through the wishes. */
export function AddToOrder({ changes, chosen, onToggle }: AddToOrderProps) {
  if (changes.length === 0) return null;
  return (
    <div
      role="group"
      aria-label="Change your order"
      onKeyDown={moveWithArrows}
      className="flex w-full flex-wrap justify-center gap-x-1.5 gap-y-1.5 px-2 pt-2.5 max-[374px]:px-1 compact:pt-2 short:pt-1.5"
    >
      {changes.map((change) => (
        <WishButton
          key={change.id}
          name={change.name}
          isOn={chosen.includes(change)}
          onPress={() => onToggle(change)}
          className="bg-[#fff] text-[#112d4e] shadow-[0_2px_6px_rgb(20_30_50/0.18)] outline-[#112d4e] aria-pressed:bg-[#112d4e] aria-pressed:text-[#fff]"
        />
      ))}
    </div>
  );
}
