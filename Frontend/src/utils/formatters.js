/**
 * Format a number as Rupees (Rs.) currency string
 * @param {number|string} amount
 * @returns {string}
 */
export function formatCurrency(amount) {
  const numeric = typeof amount === 'string' ? parseFloat(amount) : amount;
  if (isNaN(numeric) || numeric == null) return 'Rs. 0.00';
  return `Rs. ${new Intl.NumberFormat('en-US', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(numeric)}`;
}

/**
 * Format an ISO date string into a friendly readable format
 * @param {string|Date} dateString
 * @returns {string}
 */
export function formatDate(dateString) {
  if (!dateString) return 'N/A';
  try {
    const date = new Date(dateString);
    if (isNaN(date.getTime())) return 'N/A';
    return new Intl.DateTimeFormat('en-US', {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    }).format(date);
  } catch {
    return 'N/A';
  }
}

/**
 * Safely normalize order status from string or C# enum integers (0, 1, 2, 3, 4)
 * @param {string|number} status
 * @returns {string} 'Pending' | 'Processing' | 'Shipped' | 'Delivered' | 'Cancelled'
 */
export function normalizeOrderStatus(status) {
  if (status === null || status === undefined) return 'Pending';
  const enumMap = ['Pending', 'Processing', 'Shipped', 'Delivered', 'Cancelled'];

  if (typeof status === 'number') {
    return enumMap[status] || 'Pending';
  }

  const str = String(status).trim();
  if (/^\d+$/.test(str)) {
    const idx = parseInt(str, 10);
    return enumMap[idx] || 'Pending';
  }

  return str || 'Pending';
}
