import type { ReactNode } from "react";

export interface OpenBoxProps {
  /** What stands in the box. */
  children: ReactNode;
}

/** A box without a lid, on the point 0, 0. What is in it stands behind its front. */
export function OpenBox({ children }: OpenBoxProps) {
  return (
    <>
      <path d="M-27 -36H27L31 -30H-31Z" fill="#3f5d87" />
      {children}
      <path d="M-31 -30H31V-3Q31 0 28 0H-28Q-31 0 -31 -3Z" fill="#7fa3cf" />
      <path d="M-31 -9H31V-3Q31 0 28 0H-28Q-31 0 -31 -3Z" fill="#6488b8" />
      <path
        d="M-31 -30L-43 -23M31 -30L43 -23"
        stroke="#a3bfe0"
        strokeWidth="5"
        strokeLinecap="round"
      />
    </>
  );
}
