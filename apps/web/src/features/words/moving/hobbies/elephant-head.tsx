import { Part } from "./part.tsx";

/** The head of an elephant that looks to the right. Its trunk and its ear are parts of their own. */
export function ElephantHead() {
  return (
    <>
      <Part is="trunk" at={[14, 2]}>
        <path
          d="M-3 -2C9 -1 12 8 11 17C10 24 16 26 20 22"
          fill="none"
          stroke="#8796ae"
          strokeWidth="10.500"
          strokeLinecap="round"
        />
        <path
          d="M-5 -2C9 -1 12 8 11 17C10 24 16 26 20 22"
          fill="none"
          stroke="#a7b4c8"
          strokeWidth="8.400"
          strokeLinecap="round"
        />
        <path
          d="M7.500 7L13.500 5.500M8 12.500H14M7.500 18L13.500 19"
          stroke="#8796ae"
          strokeWidth="1.400"
          strokeLinecap="round"
        />
      </Part>
      <path d="M-14 0C-14 -13 -6 -19 4 -19S21 -11 21 0S14 15 4 15S-14 11 -14 0Z" fill="#a7b4c8" />
      <path d="M13 9C14 14 18 16 22 14C20 11 19 9 18 7Z" fill="#fff6e0" />
      <path
        d="M4 9Q8 12 12 9.500"
        fill="none"
        stroke="#5f6d85"
        strokeWidth="1.800"
        strokeLinecap="round"
      />
      <ellipse cx="7" cy="-2" rx="2.600" ry="3.200" fill="#33201c" />
      <circle cx="8" cy="-3.200" r="1" fill="#ffffff" />
      <ellipse cx="16" cy="-2" rx="2.300" ry="3.100" fill="#33201c" />
      <circle cx="16.800" cy="-3.200" r=".9" fill="#ffffff" />
      <ellipse cx="4" cy="5" rx="2.800" ry="1.900" fill="#d9a5a8" />
      <Part is="ear" at={[-5, -4]}>
        <path d="M2 -8C-11 -17 -24 -6 -20 9C-16 20 -3 18 3 9Z" fill="#7d8ca6" />
        <path d="M-1 -4C-10 -10 -19 -1 -16 8C-13 15 -4 13 0 7Z" fill="#dba9a4" />
      </Part>
    </>
  );
}
