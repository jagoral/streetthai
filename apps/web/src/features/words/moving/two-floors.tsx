import { Meadow } from "./meadow.tsx";

/** A house on the meadow that is open at the front, with a floor above the other and stairs between them. */
export function TwoFloors() {
  return (
    <>
      <Meadow />
      <path d="M18 -78L83 -97L148 -78Z" fill="#d9705c" />
      <rect x="26" y="-79" width="114" height="79" fill="var(--room)" />
      <rect x="26" y="-41" width="114" height="41" fill="var(--room-below)" />
      <path d="M26 -79V0M140 -79V0" stroke="#c98f5a" strokeWidth="4" />
      <path d="M26 -2H140M26 -41H72" stroke="#a96f3f" strokeWidth="4" />
      <path
        d="M72 -41V-33H80V-25H88V-17H96V-9H104V-2"
        fill="none"
        stroke="#a96f3f"
        strokeWidth="4"
        strokeLinejoin="round"
      />
      <rect x="112" y="-68" width="15" height="14" rx="2" fill="var(--window)" />
      <rect x="36" y="-31" width="15" height="14" rx="2" fill="var(--window)" />
    </>
  );
}
