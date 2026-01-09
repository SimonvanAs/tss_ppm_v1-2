/**
 * Sanitization utilities for AI prompts.
 * Prevents prompt injection attacks by escaping special characters
 * that could break out of XML delimiters used in structured prompts.
 */

/**
 * Sanitize user input to prevent prompt injection attacks.
 * - Escapes XML special characters to prevent breaking out of XML delimiters
 * - Removes control sequences that could confuse parsing
 * - Normalizes whitespace for cleaner prompts
 *
 * @param input - Raw user input string
 * @returns Sanitized string safe for inclusion in XML-delimited prompts
 */
export function sanitizeInput(input: string): string {
  if (!input) return '';

  return input
    // Remove null bytes and other control characters (except newlines and tabs)
    .replace(/[\x00-\x08\x0B\x0C\x0E-\x1F\x7F]/g, '')
    // Escape XML special characters to prevent breaking out of XML delimiters
    // Order matters: escape & first to avoid double-escaping
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    // Normalize multiple newlines to max 2
    .replace(/\n{3,}/g, '\n\n')
    // Trim excessive whitespace
    .trim();
}
