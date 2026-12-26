/** Only on the branch to try, which never merges: goes back to `/try.html` when the exercise was opened there. */
export function backToTry(): boolean {
  if (sessionStorage.getItem("streetthai.try") === null) return false;
  location.assign("/try.html");
  return true;
}
