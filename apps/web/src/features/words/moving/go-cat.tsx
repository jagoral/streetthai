import { CatFromBehind } from "./cat-from-behind.tsx";
import { HillPath } from "./hill-path.tsx";

/** It walks away along the path, and then it is gone over the hill. */
export function GoCat() {
  return (
    <HillPath>
      <g className="go-way">
        <g className="go-gait">
          <CatFromBehind />
        </g>
      </g>
      <clipPath id="go-sky">
        <rect x="-20" y="-120" width="206" height="69" />
      </clipPath>
      <g clipPath="url(#go-sky)">
        <g className="go-over">
          <CatFromBehind />
        </g>
      </g>
    </HillPath>
  );
}
