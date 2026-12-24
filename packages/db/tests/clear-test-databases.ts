/** Deletes every IndexedDB database with `nameFragment` in its name. */
export async function clearTestDatabases(nameFragment: string): Promise<void> {
  const databases = await indexedDB.databases();
  const names = databases.flatMap(({ name }) => (name?.includes(nameFragment) ? [name] : []));
  await Promise.all(names.map(deleteDatabase));
}

function deleteDatabase(name: string): Promise<void> {
  return new Promise((resolve, reject) => {
    const request = indexedDB.deleteDatabase(name);
    const once = { once: true };
    request.addEventListener("success", () => resolve(), once);
    request.addEventListener("error", () => reject(request.error), once);
    request.addEventListener("blocked", () => reject(new Error(`${name} is still open`)), once);
  });
}
