export interface CoinProps {
  x: number;
  y: number;
}

/** A coin that lies flat. */
export function Coin({ x, y }: CoinProps) {
  return (
    <g transform={`translate(${x} ${y})`}>
      <path d="M-11 -4V0C-11 4.500 11 4.500 11 0V-4Z" fill="#cf9a1f" />
      <ellipse cy="-4" rx="11" ry="3.500" fill="#f4c23c" />
    </g>
  );
}
