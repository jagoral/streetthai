/**
 * Waits for every task, then throws the first failure. Unlike `Promise.all`, nothing is still
 * running, and spending, once a failure is reported.
 */
export async function settleAll<Value>(tasks: readonly Promise<Value>[]): Promise<Value[]> {
  const results = await Promise.allSettled(tasks);
  return results.map((result) => {
    if (result.status === "rejected") throw result.reason;
    return result.value;
  });
}
