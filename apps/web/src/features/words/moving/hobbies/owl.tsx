import { Part } from "./part.tsx";

export interface OwlProps {
  name: string;
  at: readonly [x: number, y: number];
  size: number;
  coat: string;
  shade: string;
}

/** An owl with a scarf. It looks at the Learner, and its head can turn all the way round. */
export function Owl({ name, at: [x, y], size, coat, shade }: OwlProps) {
  return (
    <g transform={`translate(${x} ${y}) scale(${size})`}>
      <Part is={`${name}-owl`}>
        <path d="M-17 14V0C-19 -20 -11 -26 0 -26S19 -20 17 0V14Z" fill={coat} />
        <path d="M-11 14V0C-12 -14 -7 -19 0 -19S12 -14 11 0V14Z" fill="#f7e8cf" />
        <path
          d="M-6 -9L-3 -6L0 -9L3 -6L6 -9M-6 -2L-3 1L0 -2L3 1L6 -2"
          fill="none"
          stroke={shade}
          strokeWidth="1.600"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        <Part is={`${name}-wing-left`} at={[-15, -19]}>
          <path d="M3 -3C-7 -1 -8 12 -3 20C3 16 6 6 3 -3Z" fill={shade} />
        </Part>
        <Part is={`${name}-wing-right`} at={[15, -19]}>
          <path d="M-3 -3C7 -1 8 12 3 20C-3 16 -6 6 -3 -3Z" fill={shade} />
        </Part>
        <Part is={`${name}-worn`}>
          <path d="M-14 -25Q0 -18 14 -25L15 -19Q0 -12 -15 -19Z" fill="#3f5f8f" />
          <path d="M5 -19L12 -20L14 -4H7Z" fill="#3f5f8f" />
          <path
            d="M-9.500 -23.300L-10 -17L-5.500 -15.900L-5 -21.900ZM-1.800 -21.500V-15.400L2.700 -15.500V-21.600ZM6 -14L13 -15L13.500 -10.500L6.500 -9.500Z"
            fill="#f4c23c"
          />
        </Part>
        <Part is={`${name}-head`} at={[0, -24]}>
          <path
            d="M-13 -13C-17 -21 -16 -25 -13.500 -25C-9 -24 -6 -21 -3 -18ZM13 -13C17 -21 16 -25 13.500 -25C9 -24 6 -21 3 -18Z"
            fill={shade}
          />
          <ellipse cy="-9" rx="17" ry="13" fill={coat} />
          <clipPath id={`owl-${name}`}>
            <ellipse cy="-9" rx="17" ry="13" />
          </clipPath>
          <g clipPath={`url(#owl-${name})`}>
            <Part is={`${name}-nape`} at={[0, -9]}>
              <path d="M-9 13C-13 0 -9 -13 0 -13S13 0 9 13Z" fill={shade} opacity=".35" />
              <path
                d="M-9 -6L-6 -3L-3 -6L0 -3L3 -6L6 -3L9 -6M-6 0L-3 3L0 0L3 3L6 0M-3 6L0 9L3 6"
                fill="none"
                stroke={shade}
                strokeWidth="1.800"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            </Part>
            <Part is={`${name}-face`} at={[0, -9]}>
              <path
                d="M0 -6C-5 -13 -16 -10 -15 0C-14 9 -4 11 0 7C4 11 14 9 15 0C16 -10 5 -13 0 -6Z"
                fill="#f7e8cf"
              />
              <circle cx="-7" cy="-.500" r="5.400" fill="#f4b52e" />
              <circle cx="7" cy="-.500" r="5.400" fill="#f4b52e" />
              <Part is={`${name}-pupils`} at={[0, -0.5]}>
                <circle cx="-7" r="3" fill="#33201c" />
                <circle cx="7" r="3" fill="#33201c" />
                <circle cx="-6" cy="-1.200" r="1" fill="#ffffff" />
                <circle cx="8" cy="-1.200" r="1" fill="#ffffff" />
              </Part>
              <path d="M-2.500 2.500H2.500L0 7Z" fill="#e58a35" />
            </Part>
          </g>
        </Part>
        <Part is={`${name}-banner`} at={[0, -48]}>
          <path d="M-25 -4Q0 1 25 -4V4Q0 9 -25 4Z" fill="#3f5f8f" />
          <path
            d="M-19 -3L-13 -2V6L-19 5ZM-7 -1.200L-1 -1V7L-7 6.800ZM5 -1L11 -1.600V6.400L5 7ZM17 -2.600L22 -3.500V4.500L17 5.400Z"
            fill="#f4c23c"
          />
          <circle cx="-23" cy="1" r="3.600" fill={shade} />
          <circle cx="23" cy="1" r="3.600" fill={shade} />
        </Part>
      </Part>
    </g>
  );
}

/** Behind the head, on both sides of it, a face is out of sight. */
export const outOfSight = 34;
