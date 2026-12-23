/**
 * The StreetThai logo (ADR-0004) as closed SVG paths on a 120 x 120 canvas, shared by the in-app mark and
 * the app icons: the letter tho thahan with a ring head, the ball that fills the ring, and the wave the
 * letter stands in on the icon tile. The letter's head is solid, so always draw the ball on top of it.
 */
export const logoPaths = {
  letter:
    "M37.57 64.88 L37.57 85.18 A7.76 7.76 0 0 0 45.33 92.94 L47.06 92.94 A7.76 7.76 0 0 0 54.82 85.18 C55.04 77.35 56.46 70.88 59.33 63.58 C61.79 57.35 65.99 49.44 70.7 44.67 C74.21 41.12 79.62 40.77 83.34 44.09 C87.04 47.39 86.75 52.5 86.75 57.03 L86.75 85.18 A7.76 7.76 0 0 0 94.51 92.94 L96.24 92.94 A7.76 7.76 0 0 0 104 85.18 L104 60.64 C104 51.82 104.34 44.8 99.76 36.75 C95.53 29.31 88.35 24.75 79.77 24.32 C75.45 24.11 71.82 24.85 68.12 27.16 C65.2 28.98 62.6 31.7 59.56 36 C57.64 38.59 54.11 38.24 52.74 35.33 A18.98 18.98 0 1 0 34 61 C36.15 61.28 37.46 62.71 37.57 64.88 Z",
  ball: "M23.87 42.04 A11.11 11.11 0 0 1 46.09 42.04 A11.11 11.11 0 0 1 23.87 42.04 Z",
  wave: "M-5 86 C10 75 32 70 52 79 C72 88 86 90 101 85 C116 80 118 78 125 79 L125 130 L-5 130 Z",
} as const;
