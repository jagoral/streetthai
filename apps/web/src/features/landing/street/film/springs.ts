export interface Spring {
  at: number;
  speed: number;
  to: number;
  readonly pull: number;
  readonly drag: number;
}

export function spring(pull: number, drag: number, at = 0): Spring {
  return { at, speed: 0, to: at, pull, drag };
}

export function swing(moving: Spring, seconds: number): boolean {
  moving.speed += (-moving.pull * (moving.at - moving.to) - moving.drag * moving.speed) * seconds;
  moving.at += moving.speed * seconds;
  return (
    Math.abs(moving.speed) > 0.002 * Math.sqrt(moving.pull) ||
    Math.abs(moving.at - moving.to) > 0.0008
  );
}

export interface Springs {
  readonly tilt: Spring;
  readonly catHead: Spring;
  readonly catArm: Spring;
  readonly dogHead: Spring;
  readonly dogEar: Spring;
  readonly beeHead: Spring;
  readonly lookAcross: Spring;
  readonly lookDown: Spring;
  readonly catLeftEar: Spring;
  readonly catRightEar: Spring;
  readonly beeLeftEar: Spring;
  readonly beeRightEar: Spring;
  readonly pin: Spring;
}

export function createSprings(): Springs {
  return {
    tilt: spring(150, 5.5),
    catHead: spring(420, 26),
    catArm: spring(210, 5),
    dogHead: spring(420, 26),
    dogEar: spring(90, 7),
    beeHead: spring(420, 26),
    lookAcross: spring(170, 24),
    lookDown: spring(170, 24),
    catLeftEar: spring(260, 13),
    catRightEar: spring(260, 13),
    beeLeftEar: spring(200, 11),
    beeRightEar: spring(200, 11),
    pin: spring(320, 14),
  };
}
