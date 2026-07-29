import { extname } from 'node:path';
import { ConvertyValidationError } from '../errors';

/**
 * Extension -> MIME type mapping. Only covers image types actually usable by the upload flow.
 * Extend this map if the API is confirmed to accept additional formats.
 */
const EXTENSION_MIME_MAP: Record<string, string> = {
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.webp': 'image/webp',
  '.gif': 'image/gif',
};

/** Infers a MIME type from a file path's extension. Throws for unrecognized extensions. */
export function inferMimeType(filePath: string): string {
  const ext = extname(filePath).toLowerCase();
  const mimeType = EXTENSION_MIME_MAP[ext];
  if (!mimeType) {
    throw new ConvertyValidationError(
      `Cannot infer MIME type for file "${filePath}": unsupported extension "${ext}". ` +
        'Pass an explicit mimeType instead.',
    );
  }
  return mimeType;
}
