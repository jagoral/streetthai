import type { ReactNode } from "react";
import { Box } from "./box.tsx";
import { Coin } from "./coin.tsx";

export interface TwoPricesProps {
  /** The cat, in front of both boxes. */
  children: ReactNode;
}

const pile = Array.from({ length: 8 }, (_, index) => index);

/** The place of "cheap" and of "expensive": the same box twice. One costs one coin, the other a high pile. */
export function TwoPrices({ children }: TwoPricesProps) {
  return (
    <>
      <ellipse cx="83" cy="-1" rx="78" ry="3" className="moving-shadow" />
      <g className="low-price">
        <g transform="translate(77 -2)">
          <Box />
          <Tag price="1" />
          <g className="low-coin">
            <Coin x={0} y={-30} />
          </g>
        </g>
      </g>
      <g className="high-price">
        <g transform="translate(136 -2)">
          <Box />
          <Tag price="1,000" />
          {pile.map((place) => (
            <g
              key={place}
              className="high-coin"
              style={{ transitionDelay: `calc(var(--voice-at) + ${place * 80}ms)` }}
            >
              <Coin x={place % 2 === 0 ? 0 : 1.5} y={-30 - place * 5.6} />
            </g>
          ))}
        </g>
      </g>
      {children}
    </>
  );
}

interface TagProps {
  price: string;
}

function Tag({ price }: TagProps) {
  return (
    <>
      <path d="M-20 -20H19L26 -12L19 -4H-20Q-22 -4 -22 -6V-18Q-22 -20 -20 -20Z" fill="#ffd257" />
      <circle cx="21" cy="-12" r="1.600" fill="#fffdf6" />
      <text x="-2" y="-7.600" textAnchor="middle" fontSize="12" fontWeight="700" fill="#33201c">
        {price}
      </text>
    </>
  );
}
