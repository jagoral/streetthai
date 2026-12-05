const localHostnames = new Set(["localhost", "127.0.0.1", "[::1]"]);
const realFetch = globalThis.fetch;

globalThis.fetch = async function localhostOnlyFetch(input, init) {
  const url = new URL(input instanceof Request ? input.url : input);
  if (!localHostnames.has(url.hostname)) {
    throw new TypeError("fetch failed", {
      cause: new Error(`Blocked request to non-localhost origin ${url.origin}`),
    });
  }
  return realFetch(input, init);
};
