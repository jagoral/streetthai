export * as authSchema from "./auth-schema.ts";
export * as progressSchema from "./progress-schema.ts";
export {
  drizzleAuthDatabase,
  memoryAuthDatabase,
  type AuthAdapters,
  type AuthDatabase,
  type EmailSender,
  type Learner,
  type MemoryAuthRow,
  type MemoryAuthStore,
  type OutgoingEmail,
} from "./lib/auth.ts";
export { createApi, type ApiAdapters, type App, type PassAdapters } from "./lib/create-api.ts";
export {
  ApiError,
  apiErrorBodySchema,
  apiErrorCodes,
  apiErrorStatus,
  apiIssueSchema,
  toApiError,
  type ApiErrorBody,
  type ApiErrorCode,
  type ApiIssue,
} from "./lib/errors.ts";
export {
  paddleWebhookAckSchema,
  type PaddleAdapters,
  type PaddleWebhookAck,
} from "./lib/paddle-webhook.ts";
export {
  drizzleProgressStore,
  memoryProgressStore,
  type MemoryProgressStoreOptions,
  type ProgressStore,
} from "./lib/progress-store.ts";
export { maxProgressBytes } from "./lib/progress.ts";
export {
  createPaddleSubscriptions,
  PaddleRefusalError,
  type CheckoutAgreement,
  type PaddleSight,
  type PaddleSubscriptions,
} from "./lib/paddle-subscriptions.ts";
export { createPassKeeper, type PassChangeOutcome, type PassKeeper } from "./lib/pass-keeper.ts";
export { createFakePaddle, type FakePaddle, type FakePayment } from "./lib/test-paddle.ts";
export { createTestApi, type TestApiOverrides } from "./lib/test-api.ts";
