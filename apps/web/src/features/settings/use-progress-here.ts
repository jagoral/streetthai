import { useEffect, useState } from "react";
import type { LeftProgress, ProgressHere } from "./left-progress.ts";

/** Before the device has answered, and when it cannot. */
const nothingKnown: ProgressHere = { isAllSent: undefined, others: [], ofNobody: 0 };

/** So long after a look it looks again, until the account holds everything. */
const lookAgainMs = 1_000;

/** What of anybody's progress is on this device now. It follows an exchange that ends while Settings is open. */
export function useProgressHere(
  left: Pick<LeftProgress, "look"> | undefined,
  /** The sign-in that it is about. */
  token: string | undefined,
): ProgressHere {
  const [here, setHere] = useState(nothingKnown);

  useEffect(() => {
    let isOver = false;
    let next: ReturnType<typeof setTimeout> | undefined;
    async function look(): Promise<void> {
      const found = await left?.look().catch(() => undefined);
      if (isOver || found === undefined) return;
      setHere(found);
      if (found.isAllSent === false || found.isAllSent === "asked")
        next = setTimeout(() => void look(), lookAgainMs);
    }
    void look();
    return () => {
      isOver = true;
      clearTimeout(next);
    };
  }, [left, token]);

  return here;
}

/** Under the address of whoever is signed in. */
export function signedInDetail({ isAllSent }: ProgressHere): string {
  if (isAllSent === undefined || isAllSent === "asked") return "Signed in with email";
  return isAllSent
    ? "Signed in. Your progress is in your account."
    : "Signed in. Your newest progress is not in your account yet. The app tries again by itself.";
}
