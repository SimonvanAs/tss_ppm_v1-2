/**
 * Get status badge color for calibration session status
 * @param {string} status - Session status (DRAFT, SCHEDULED, IN_PROGRESS, etc.)
 * @returns {string} Hex color code
 */
export const getStatusColor = (status) => {
  switch (status) {
    case 'DRAFT': return '#6c757d';
    case 'SCHEDULED': return '#004A91';
    case 'IN_PROGRESS': return '#CC0E70';
    case 'PENDING_APPROVAL': return '#FFA500';
    case 'COMPLETED': return '#28A745';
    case 'CANCELLED': return '#DC3545';
    default: return '#6c757d';
  }
};

/**
 * Convert API enum values to camelCase for translation keys
 * e.g., "IN_PROGRESS" -> "inProgress", "BUSINESS_UNIT" -> "businessUnit"
 * @param {string} str - Snake case string
 * @returns {string} Camel case string
 */
export const toCamelCase = (str) => {
  if (!str) return '';
  return str
    .toLowerCase()
    .split('_')
    .map((word, index) =>
      index === 0 ? word : word.charAt(0).toUpperCase() + word.slice(1)
    )
    .join('');
};

/**
 * Filter calibration items by selected grid cell
 * @param {Array} items - All calibration items
 * @param {string|null} selectedCell - Selected cell in format "whatPos-howPos" or null
 * @returns {Array} Filtered items
 */
export const filterItemsByCell = (items, selectedCell) => {
  if (!selectedCell) return items;

  return items.filter(item => {
    const whatPos = Math.round(item.original.whatScore < 1.5 ? 1 : item.original.whatScore < 2.5 ? 2 : 3);
    const howPos = Math.round(item.original.howScore < 1.5 ? 1 : item.original.howScore < 2.5 ? 2 : 3);
    return `${whatPos}-${howPos}` === selectedCell;
  });
};
