/**
 * Date formatting utilities for consistent date display across the application
 */

/**
 * Format a date string to locale date string
 * @param {string|Date} dateString - Date to format
 * @returns {string} Formatted date or '-' if invalid
 */
export function formatDate(dateString) {
  if (!dateString) return '-';
  return new Date(dateString).toLocaleDateString();
}

/**
 * Format a date string to locale date and time string
 * @param {string|Date} dateString - Date to format
 * @returns {string} Formatted date and time or '-' if invalid
 */
export function formatDateTime(dateString) {
  if (!dateString) return '-';
  return new Date(dateString).toLocaleString();
}

/**
 * Format a date string with short month (e.g., "Jan 15, 2024")
 * @param {string|Date} dateString - Date to format
 * @returns {string} Formatted date or '-' if invalid
 */
export function formatDateShort(dateString) {
  if (!dateString) return '-';
  return new Date(dateString).toLocaleDateString(undefined, {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
  });
}

/**
 * Format a date string with long month in en-GB format (e.g., "15 January 2024")
 * @param {string|Date} dateString - Date to format
 * @returns {string} Formatted date or '-' if invalid
 */
export function formatDateLong(dateString) {
  if (!dateString) return '-';
  return new Date(dateString).toLocaleDateString('en-GB', {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  });
}
