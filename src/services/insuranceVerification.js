const BaseVerificationService = require('./baseVerificationService');
const axios = require('axios');

class InsuranceVerificationService extends BaseVerificationService {
  constructor() {
    super('InsuranceVerification');
    // Simple approach: use mock by default, can be extended later
    this.provider = process.env.INSURANCE_API_PROVIDER || 'mock';
    this.apiKey = process.env.INSURANCE_API_KEY || '';
    this.timeout = 15000;
  }

  /**
   * Verify the insurance policy information
   * @param {string} vin - Vehicle Identification Number
   * @param {Object} insuranceInfo - Insurance information
   * @returns {Promise<Object>} - Verification result
   */
  async verify(vin, insuranceInfo) {
    if (!insuranceInfo || !insuranceInfo.policyNumber) {
      throw new Error('Insurance policy number is required');
    }

    // For now, use mock implementation
    // In the future, we can add real provider integrations
    return await this.verifyWithMock(vin, insuranceInfo);
  }

  /**
   * Mock insurance verification service for development and testing
   * @param {string} vin - Vehicle Identification Number
   * @param {Object} insuranceInfo - Insurance information
   * @returns {Promise<Object>} - Verification result
   */
  async verifyWithMock(vin, insuranceInfo) {
    // Simulate network delay
    await new Promise(resolve => setTimeout(resolve, 800));

    const normalizedVin = this.normalizeVin(vin);
    const policyNumber = insuranceInfo.policyNumber || '';

    // Basic validation
    if (!policyNumber) {
      return {
        success: false,
        error: 'Insurance policy number is required',
        provider: 'Mock'
      };
    }

    // Simulate occasional failures for demonstration (10% failure rate)
    const random = Math.random();
    if (random < 0.1) {
      return {
        success: false,
        error: 'Insurance verification service temporarily unavailable',
        provider: 'Mock'
      };
    }

    // Mock successful response
    const vinMatch = normalizedVin.length === 17 && Math.random() > 0.2; // 80% match rate
    const isActive = Math.random() > 0.1; // 90% active rate
    const coverageAdequate = Math.random() > 0.2; // 80% adequate coverage

    return {
      success: true,
      data: {
        policyNumber,
        provider: 'Mock',
        providerName: 'Mock Insurance Provider',
        status: isActive ? 'ACTIVE' : 'EXPIRED',
        effectiveDate: '2026-01-01',
        expirationDate: '2027-01-01',
        coverageType: ['Cargo Liability', 'Auto Liability'],
        coverageLimits: {
          cargoLiability: '1000000',
          autoLiability: '1000000'
        },
        vinMatch,
        isActive,
        coverageAdequate,
        lastUpdated: new Date().toISOString(),
        rawData: {}
      },
      timestamp: new Date().toISOString()
    };
  }
}

module.exports = new InsuranceVerificationService();
