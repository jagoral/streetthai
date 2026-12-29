export interface Visitor {
  hasActed: boolean;
  holdsBall: boolean;
  hasPulled: boolean;
  tilt: number;
}

export function newVisitor(): Visitor {
  return { hasActed: false, holdsBall: false, hasPulled: false, tilt: 0 };
}
