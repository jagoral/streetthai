import { Part } from "./part.tsx";

/** The ears of the rabbit. They lag behind when it moves. */
export function RabbitEars() {
  return (
    <Part is="ears" at={[-3, -12]}>
      <path d="M-9 2C-17 -14 -16 -30 -10 -31C-4 -30 -2 -14 -2 1Z" fill="#d8cfd0" />
      <path d="M1 1C-1 -16 3 -31 9 -31C15 -29 12 -12 8 3Z" fill="#f4efec" />
      <path d="M3.500 -3C3 -16 5.500 -26 8.500 -26C11 -24 9.500 -12 6.500 -2Z" fill="#f3b6b0" />
    </Part>
  );
}
