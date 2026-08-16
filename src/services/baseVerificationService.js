// Base class for all verification services
class BaseVerificationService {
  constructor(serviceName) {
    this.serviceName = serviceName;
  }

  /**
   * Verify the given data - to be implemented by subclasses
   * @param {Object} data - The data to verify
   * @returns {Promise<Object>} - Verification result
   */
  async verify(data) {
    throw new Error(`${this.serviceName}.verify() method must be implemented`);
  }

  /**
   * Normalize VIN (remove spaces, uppercase)
   * @param {string} vin - Vehicle Identification Number
   * @returns {string} - Normalized VIN
   */
  normalizeVin(vin) {
    if (!vin) return '';
    return vin.toUpperCase().replace(/\s/g, '');
  }

  /**
   * Normalize name (uppercase, trim)
   * @param {string} name - Name to normalize
   * @returns {string} - Normalized name
   */
  normalizeName(name) {
    if (!name) return '';
    return name.toUpperCase().trim();
  }

  /**
   * Calculate similarity between two strings (simple token set ratio)
   * @param {string} a - First string
   * @param {string} b - Second string
   * @returns {number} - Similarity score between 0 and 1
   */
  stringSimilarity(a, b) {
    if (!a || !b) return 0;
    const setA = new Set(a.toUpperCase().split(/\s+/));
    const setB = new Set(b.toUpperCase().split(/\s+/));
    const intersection = [...setA].filter(x => setB.has(x)).length;
    const union = setA.size + setB.size - intersection;
    return union === 0 ? 0 : intersection / union;
  }
}

module.exports = BaseVerificationService;
