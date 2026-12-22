/**
 * Format amount to Nepali Rupee (NPR / Rs.)
 * Uses South Asian numbering format (e.g. Rs. 1,500 or Rs. 1,00,000)
 */
export const formatPrice = (amount) => {
  if (amount === null || amount === undefined || isNaN(amount)) return 'Rs. 0';
  return `Rs. ${Number(amount).toLocaleString('en-IN')}`;
};

export default formatPrice;

