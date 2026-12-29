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
  readonly wholeRide: Spring;
  readonly tilt: Spring;
  readonly lean: Spring;
  readonly dogEar: Spring;
  readonly lookAcross: Spring;
  readonly lookDown: Spring;
  readonly catLeftEar: Spring;
  readonly catRightEar: Spring;
  readonly beeLeftEar: Spring;
  readonly beeRightEar: Spring;
}

export function createSprings(): Springs {
  return {
    wholeRide: spring(90, 19),
    tilt: spring(150, 5.5),
    lean: spring(120, 9),
    dogEar: spring(90, 7),
    lookAcross: spring(170, 24),
    lookDown: spring(170, 24),
    catLeftEar: spring(260, 13),
    catRightEar: spring(260, 13),
    beeLeftEar: spring(200, 11),
    beeRightEar: spring(200, 11),
  };
}
