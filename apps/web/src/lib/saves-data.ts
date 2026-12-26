/** Whether the browser asks pages to save data. Chromium says so. Safari and Firefox never do. */
export function savesData(): boolean {
  const connection: object | undefined = Reflect.get(navigator, "connection");
  return connection !== undefined && Reflect.get(connection, "saveData") === true;
}
