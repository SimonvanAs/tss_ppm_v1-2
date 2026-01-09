/**
 * Grid position labels for the 9-grid visualization
 * Maps WHAT-axis (1-3) x HOW-axis (1-3) to grid cell labels (A1-C3)
 */
export const GRID_LABELS = {
  '1-1': 'C1', '2-1': 'B1', '3-1': 'A1',
  '1-2': 'C2', '2-2': 'B2', '3-2': 'A2',
  '1-3': 'C3', '2-3': 'B3', '3-3': 'A3',
};

/**
 * Get grid label for given WHAT and HOW positions
 * @param {number} whatPos - WHAT axis position (1-3)
 * @param {number} howPos - HOW axis position (1-3)
 * @returns {string} Grid label (e.g., 'A1', 'B2') or '-' if invalid
 */
export function getGridLabel(whatPos, howPos) {
  return GRID_LABELS[`${whatPos}-${howPos}`] || '-';
}
