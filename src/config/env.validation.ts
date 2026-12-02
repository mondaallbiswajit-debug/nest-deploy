const REQUIRED_ENV_VARS = ['AWS_REGION', 'AWS_S3_BUCKET'] as const;

/** Fails app startup with a clear message if required env vars are missing. */
export function validateEnv(
  config: Record<string, unknown>,
): Record<string, unknown> {
  const missing = REQUIRED_ENV_VARS.filter((key) => !config[key]);
  if (missing.length > 0) {
    throw new Error(
      `Missing required environment variables: ${missing.join(', ')}. See .env.example.`,
    );
  }
  return config;
}
