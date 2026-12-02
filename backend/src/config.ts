import * as functions from 'firebase-functions';

/**
 * Reads a secret from the environment, falling back to `firebase functions:config`.
 * Example: getSecret('STRIPE_WEBHOOK_SECRET', 'stripe', 'webhook_secret') reads
 * process.env.STRIPE_WEBHOOK_SECRET, then functions.config().stripe.webhook_secret.
 */
export function getSecret(envName: string, configGroup: string, configKey: string): string | undefined {
  const fromEnv = process.env[envName];
  if (fromEnv) return fromEnv;
  try {
    const group = functions.config()[configGroup] as Record<string, string> | undefined;
    return group?.[configKey] || undefined;
  } catch {
    return undefined;
  }
}
