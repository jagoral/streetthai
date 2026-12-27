export interface SparkProps {
  x: number;
  y: number;
  size: number;
}

export function Spark({ x, y, size }: SparkProps) {
  return (
    <g transform={`translate(${x} ${y}) scale(${size})`}>
      <path d="M0 -1L.28 -.28L1 0L.28 .28L0 1L-.28 .28L-1 0L-.28 -.28Z" className="moving-spark" />
    </g>
  );
}
