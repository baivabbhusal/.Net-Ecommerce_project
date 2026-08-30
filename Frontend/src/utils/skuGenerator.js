/**
 * Generates a standard SKU format from a product name and category
 * Example: generateSku("iPhone 15 Pro", "Smartphones") -> "SMART-IPHO-9421"
 * @param {string} productName
 * @param {string} [categoryName]
 * @returns {string}
 */
export function generateSku(productName = '', categoryName = '') {
  const catPrefix = (categoryName || 'GEN')
    .replace(/[^a-zA-Z0-9]/g, '')
    .substring(0, 4)
    .toUpperCase()
    .padEnd(3, 'X');

  const prodPrefix = (productName || 'PROD')
    .replace(/[^a-zA-Z0-9]/g, '')
    .substring(0, 4)
    .toUpperCase()
    .padEnd(3, 'X');

  const randomDigits = Math.floor(1000 + Math.random() * 9000);

  return `${catPrefix}-${prodPrefix}-${randomDigits}`;
}
