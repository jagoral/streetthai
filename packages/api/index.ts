export { createApi, type ApiAdapters, type App } from "./lib/create-api.ts";
export {
  createSessionAccessTokenVerifier,
  createSupabaseAccessTokenVerifier,
  type AccessTokenVerifier,
  type SessionLookup,
  type LearnerIdentity,
  type SupabaseAccessTokenVerifierOptions,
} from "./lib/auth.ts";
export {
  apiErrorBodySchema,
  apiErrorCodes,
  apiErrorStatus,
  InvalidAccessTokenError,
  type ApiErrorBody,
  type ApiErrorCode,
} from "./lib/errors.ts";
export {
  createScriptedLanguageModel,
  type ScriptedLanguageModelOptions,
} from "./lib/scripted-language-model.ts";
export {
  createMemoryLearnerSettingsStore,
  type LearnerSettingsStore,
  type MemoryLearnerSettingsStoreOptions,
} from "./lib/learner-settings-store.ts";
export type { SyncRoutesOptions } from "./lib/sync.ts";
export {
  learnerSettingsDocSchema,
  pullResultSchema,
  pushRowSchema,
  syncCheckpointSchema,
  type LearnerSettingsDoc,
  type PullResult,
  type PushRow,
  type SyncCheckpoint,
} from "./sync-contract.ts";
export { type AuthHandoff } from "./lib/auth-handoff.ts";
