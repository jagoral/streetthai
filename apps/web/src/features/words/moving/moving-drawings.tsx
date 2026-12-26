import type { ReactNode } from "react";
import type { MovingWordId } from "./moving-words.ts";

export interface MovingDrawingProps {
  id: MovingWordId;
}

/** Every drawing stands on the lower edge of its row, at the point 0, 0. One unit is one pixel. */
export function MovingDrawing({ id }: MovingDrawingProps) {
  const Drawing = drawings[id];
  return (
    <svg viewBox="0 -86 166 86" className="moving-drawing">
      <Drawing />
    </svg>
  );
}

const drawings: Readonly<Record<MovingWordId, () => ReactNode>> = { "word-big": Elephant };

function Elephant() {
  return (
    <g className="big-size">
      <g className="big-squash">
        <g transform="translate(-13 -141)">
          <ellipse cx="86" cy="141" rx="66" ry="4" className="moving-shadow" />
          <g className="big-tail">
            <path
              d="M132 82C147 82 151 93 148.5 106"
              fill="none"
              stroke="#76869f"
              strokeWidth="5"
              strokeLinecap="round"
            />
            <ellipse
              cx="148"
              cy="110"
              rx="4.2"
              ry="7.5"
              fill="#4f5c74"
              transform="rotate(8 148 110)"
            />
          </g>
          <path
            d="M84 106H99V137C99 139.5 97.5 141 95 141H88C85.5 141 84 139.5 84 137ZM108 106H123V137C123 139.5 121.5 141 119 141H112C109.5 141 108 139.5 108 137Z"
            fill="#5f6d85"
          />
          <path
            d="M56 84C60 70 78 64 98 64C126 64 142 78 143 102V136C143 139 141 141 138 141H127C124 141 122 139 122 136V118C112 121 98 121 88 118V136C88 139 86 141 83 141H72C69 141 67 139 67 136V112C58 104 54 94 56 84Z"
            fill="#93a2b8"
          />
          <path
            d="M118 67.5C134 73 142.5 84 143 102V136C143 139 141 141 138 141H131C133 118 134 88 118 67.5Z"
            fill="#76869f"
          />
          <g className="big-head">
            <path
              d="M30 84C30 70 40 62 53 62C67 62 76 72 75 87C74 101 64 109 52 109C46 109 44 112 43 118C42 128 37 136 28 137C20 138 13 132 13 125C13 120 19 118 22 121C25 125 29 124 30 118C31 108 30 96 30 84Z"
              fill="#93a2b8"
            />
            <path
              d="M44 103C42 112 35.5 116.5 26 116.5C32.5 112 35 108 35.5 102.5C37 98 44 98.5 44 103Z"
              fill="#fff6e0"
            />
            <path
              d="M48 103.5C51 106 55 105.5 57.5 103"
              fill="none"
              stroke="#5f6d85"
              strokeWidth="2.2"
              strokeLinecap="round"
            />
            <g className="big-ear">
              <path
                d="M57 72C68 60 87 66 89 83C91 100 80 112 69 109C59 105 52 84 57 72Z"
                fill="#76869f"
              />
              <path
                d="M63 76C70 69 81 73 82 84C83 95 77 102 71 101C65 98 60 85 63 76Z"
                fill="#d8a7a2"
              />
            </g>
            <g className="moving-eye">
              <circle cx="43" cy="83" r="3.6" fill="#33201c" />
              <circle cx="42" cy="81.8" r="1.1" fill="#ffffff" />
            </g>
          </g>
        </g>
      </g>
    </g>
  );
}
