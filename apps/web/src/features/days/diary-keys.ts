/**
 * Stands in front of the id of each entry. Each one has a key of its own, so no tab can write over what another one has
 * told, and one that a tab cannot read stays as it is.
 */
export const dayKeyPrefix = "streetthai.days.v1:";

export const lastTopKey = "streetthai.days-top.v1";
export const lastCopyKey = "streetthai.days-copy.v1";
export const notNowKey = "streetthai.days-not-now.v1";

/** How often a day was opened, and when last. It only says whether the page still tells what comes after the tap. */
export const openedDaysKey = "streetthai.days-opened.v1";
