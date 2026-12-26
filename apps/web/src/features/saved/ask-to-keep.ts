import type { SettingStorage } from "../../audio/click-sounds-setting.ts";

/** The part of `navigator.storage` that asks. Older browsers have none. */
export type KeepsData = Partial<Pick<StorageManager, "persist">>;

/**
 * Asks the browser once per device not to delete the saves by itself. Firefox shows the Learner a question
 * then, and the other browsers decide without one. A "no" changes nothing. Call it soon after a tap on Save,
 * so that the question has a reason.
 */
export async function askToKeep(
  storage: SettingStorage,
  openBrowser: () => KeepsData | undefined = () => navigator.storage,
): Promise<void> {
  try {
    if (storage.getItem(askedKey) !== null) return;
    storage.setItem(askedKey, "asked");
    await openBrowser()?.persist?.();
  } catch {
    return;
  }
}

export const askedKey = "streetthai.asked-to-keep.v1";
