/** Thrown when a pipeline command misses a key or finds no draft to work on. */
export class PipelineSetupError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "PipelineSetupError";
  }
}

export function requiredEnv(name: string): string {
  const value = process.env[name]?.trim() ?? "";
  if (value === "") throw new PipelineSetupError(`${name} is not set. Add it to .env.local.`);
  return value;
}
