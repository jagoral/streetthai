import { ElephantFromFront } from "./elephant-from-front.tsx";
import { HillPath } from "./hill-path.tsx";

/** It comes nearer along the path, and then it stands right in front. */
export function ComeElephant() {
  return (
    <HillPath>
      <g className="come-way">
        <g className="come-gait">
          <ElephantFromFront />
        </g>
      </g>
    </HillPath>
  );
}
