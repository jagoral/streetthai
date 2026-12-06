import {
  createApi,
  createMemoryLearnerSettingsStore,
  createScriptedLanguageModel,
} from "../../index.ts";

const now = () => new Date();
let nextId = 0;

const api = createApi({
  now,
  generateId: () => `harness-${++nextId}`,
  languageModel: createScriptedLanguageModel({ chunks: ["ok"], waitBetweenChunks: async () => {} }),
  verifyAccessToken: async (accessToken) => ({ learnerId: accessToken, isAnonymous: false }),
  learnerSettingsStore: createMemoryLearnerSettingsStore({ now }),
});

api.listen({ hostname: "127.0.0.1", port: 0, idleTimeout: 0 }, (server) => {
  console.log(`listening ${server.port}`);
});
