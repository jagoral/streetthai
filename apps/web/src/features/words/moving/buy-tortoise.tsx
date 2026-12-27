import { CatFace } from "./cat-face.tsx";
import { Tortoise } from "./tortoise.tsx";

interface MangoProps {
  x: number;
  y: number;
}

function Mango({ x, y }: MangoProps) {
  return (
    <g transform={`translate(${x} ${y})`}>
      <path d="M-10 4C-12 -4 -5 -9 3 -8C10 -7 12 -1 8 4C4 9 -8 10 -10 4Z" fill="#f6b52e" />
      <path d="M3 -8C10 -7 12 -1 8 4C7 -1 6 -5 3 -8Z" fill="#e98a3c" />
      <path d="M2 -8C4 -13 9 -13 12 -11C10 -8 6 -7 2 -8Z" fill="#7f9d42" />
    </g>
  );
}

/** At the fruit stall of the cat a coin goes over the counter, and a mango comes back. */
export function BuyTortoise() {
  return (
    <>
      <ellipse cx="122" cy="-1" rx="44" ry="3" className="moving-shadow" />
      <path d="M86 -30V-74M160 -30V-74" stroke="#a5652f" strokeWidth="4" strokeLinecap="round" />
      <g transform="translate(109 -44) scale(.72)">
        <CatFace />
      </g>
      <path
        d="M80 -86H166V-70C166 -62 152 -62 152 -70C152 -62 138 -62 138 -70C138 -62 124 -62 124 -70C124 -62 109 -62 109 -70C109 -62 95 -62 95 -70C95 -62 80 -62 80 -70Z"
        fill="#e2583e"
      />
      <path
        d="M95 -86H109V-70C109 -62 95 -62 95 -70ZM124 -86H138V-70C138 -62 124 -62 124 -70ZM152 -86H166V-70C166 -62 152 -62 152 -70Z"
        fill="#fdf0d8"
      />
      <rect x="80" y="-30" width="86" height="28" rx="3" fill="#c9814a" />
      <path d="M80 -20H166M80 -11H166" stroke="#a5652f" strokeWidth="1.600" />
      <Mango x={151} y={-37} />
      <g className="buy-pile-1">
        <Mango x={133} y={-37} />
      </g>
      <g className="buy-pile-2">
        <Mango x={142} y={-48} />
      </g>
      <g className="buy-mango buy-mango-1">
        <Mango x={133} y={-37} />
      </g>
      <g className="buy-mango buy-mango-2">
        <Mango x={142} y={-48} />
      </g>
      <g transform="translate(38 -2) scale(1.080)">
        <Tortoise />
      </g>
      <g className="buy-coin">
        <circle cx="76" cy="-38" r="7.500" fill="#f4c23c" stroke="#cf9a1f" strokeWidth="1.800" />
        <circle cx="76" cy="-38" r="3.600" fill="none" stroke="#cf9a1f" strokeWidth="1.500" />
      </g>
    </>
  );
}
