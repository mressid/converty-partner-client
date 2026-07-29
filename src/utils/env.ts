import { ConvertyValidationError } from '../errors';

/** Reads a required environment variable, throwing a clear error if it's missing. */
export function requireEnv(name: string): string {
  const value = process.env[name];
  if (!value) {
    throw new ConvertyValidationError(`Missing required environment variable: ${name}`);
  }
  return value;
}
