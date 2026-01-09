/**
 * Shared utility for score classification
 * Used across MyReviews, Team, AllReviews pages for consistent badge coloring
 */

/**
 * Get CSS class for score badge based on score value
 * @param {number|null|undefined} score - The score value (1-3 scale)
 * @returns {string} CSS class name: 'high', 'medium', 'low', or empty string
 */
export function getScoreClass(score) {
  if (!score) return '';
  if (score >= 2.5) return 'high';
  if (score >= 1.5) return 'medium';
  return 'low';
}
