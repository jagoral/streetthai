import type { Plugin } from "vite";

/**
 * Leaves the client of TanStack's server functions out of the files for the phone. The app has none of these functions,
 * because it talks to its own API (ADR-0005). TanStack Start still sends their client and the code that packs their
 * answers with every page, about 11 kB compressed, because one adapter of its own could ask for it.
 *
 * The build stops when somebody writes a server function, and when a new version of TanStack Start keeps the client in
 * another place.
 */
export function noServerFunctions(): Plugin {
  let isLeftOut = false;
  return {
    name: "streetthai:no-server-functions",
    apply: "build",
    enforce: "pre",
    applyToEnvironment: ({ name }) => name === "client",
    resolveId(source, importer = "") {
      if (!/\/createClientRpc(?:\.js)?$/.test(source)) return undefined;
      if (!importer.endsWith("/ServerFunctionSerializationAdapter.js"))
        throw new ServerFunctionError("FUNCTION_WRITTEN");
      isLeftOut = true;
      return emptyClient;
    },
    load: (id) =>
      id === emptyClient
        ? `export function createClientRpc() { throw new Error("The app has no server functions."); }`
        : undefined,
    generateBundle() {
      if (!isLeftOut) throw new ServerFunctionError("CLIENT_MOVED");
    },
  };
}

const emptyClient = "\0no-server-functions";

const serverFunctionErrors = {
  FUNCTION_WRITTEN:
    "The app has a server function now. Use the API (ADR-0005), or take src/no-server-functions.ts out.",
  CLIENT_MOVED:
    "TanStack Start keeps the client of its server functions in another place now. Look for it in src/no-server-functions.ts.",
} as const;

class ServerFunctionError extends Error {
  constructor(reason: keyof typeof serverFunctionErrors) {
    super(serverFunctionErrors[reason]);
    this.name = "ServerFunctionError";
  }
}
