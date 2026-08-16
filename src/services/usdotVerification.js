const BaseVerificationService = require('./baseVerificationService');
const axios = require('axios');

class USDOTVerificationService extends BaseVerificationService {
  constructor() {
    super('USDOTVerification');
    this.apiKey = process.env.USDOT_API_KEY || '';
    // Base URL for the FMCSA SAFER system (if using an official API) or a trusted third-party API
    // Note: The actual API endpoints may vary. This is a placeholder structure.
    this.baseUrl = 'https://api.fmcsa.dot.gov'; // Example, adjust as per actual API
    this.timeout = 15000; // 15 seconds
  }

  /**
   * Verify the VIN and driver information against USDOT/FMCSA records
   * @param {string} vin - Vehicle Identification Number
   * @param {Object} driverInfo - Driver information (we may use name and state for additional checks)
   * @returns {Promise<Object>} - Verification result
   */
  async verify(vin, driverInfo) {
    if (!this.apiKey) {
      throw new Error('USDOT API key not configured');
    }

    const normalizedVin = this.normalizeVin(vin);
    if (!normalizedVin) {
      throw new Error('Invalid VIN provided');
    }

    try {
      // Step 1: Search for carrier by VIN
      const searchResponse = await axios.get(`${this.baseUrl}/carrier/search/vin`, {
        params: { vin: normalizedVin, api_key: this.apiKey },
        timeout: this.timeout
      });

      // Check if we got a valid response with carrier data
      if (!searchResponse.data || !searchResponse.data.carrier) {
        return {
          success: false,
          error: 'No carrier found for the provided VIN',
          usdotNumber: null
        };
      }

      const carrier = searchResponse.data.carrier;
      const usdotNumber = carrier.usdotNumber;

      // Step 2: Get detailed carrier information (including name, address, status)
      const detailsResponse = await axios.get(`${this.baseUrl}/carrier/${usdotNumber}`, {
        params: { api_key: this.apiKey },
        timeout: this.timeout
      });

      const carrierDetails = detailsResponse.data.carrier;

      // Step 3: Check operating authority (MC/MX) status
      const authorityResponse = await axios.get(`${this.baseUrl}/carrier/${usdotNumber}/authority`, {
        params: { api_key: this.apiKey },
        timeout: this.timeout
      });

      const authorityData = authorityResponse.data || {};

      // Extract MC and MX numbers and their status
      const mcInfo = this.extractMCInfo(authorityData);
      const mxInfo = this.extractMXInfo(authorityData);

      // Determine if the carrier is authorized to operate
      const isAuthorized = mcInfo.status === 'ACTIVE' || mxInfo.status === 'ACTIVE';

      // Optional: Additional checks using driverInfo (e.g., match carrier name with driver's employer)
      // For now, we'll note if there's a mismatch but not fail the verification based solely on this.
      let nameMatch = true;
      if (driverInfo.name) {
        const carrierName = carrierDetails.legalName || '';
        nameMatch = this.stringSimilarity(driverInfo.name, carrierName) > 0.8; // 80% similarity threshold
      }

      return {
        success: true,
        data: {
          usdotNumber,
          legalName: carrierDetails.legalName || '',
          dbaName: carrierDetails.dbaName || '',
          physicalAddress: carrierDetails.physicalAddress || {},
          mailingAddress: carrierDetails.mailingAddress || {},
          status: carrierDetails.status || 'Unknown',
          mcNumber: mcInfo.number,
          mcStatus: mcInfo.status,
          mxNumber: mxInfo.number,
          mxStatus: mxInfo.status,
          isAuthorized,
          powerUnits: carrierDetails.powerUnits || 0,
          drivers: carrierDetails.driverCount || 0,
          miles: carrierDetails.miles || 0,
          fuelType: carrierDetails.fuelType || '',
          lastUpdated: carrierDetails.lastUpdated || new Date().toISOString(),
          nameMatch: nameMatch, // Indicates if driver name matches carrier name
          rawData: {
            search: searchResponse.data,
            details: detailsResponse.data,
            authority: authorityResponse.data
          }
        },
        timestamp: new Date().toISOString()
      };
    } catch (error) {
      // Handle specific error types
      if (error.code === 'ECONNABORTED') {
        throw new Error('USDOT service timeout');
      }
      if (error.response && error.response.status === 429) {
        throw new Error('USDOT service rate limit exceeded');
      }
      if (error.response && error.response.status === 401) {
        throw new Error('USDOT API authentication failed');
      }
      throw new Error(`USDOT verification failed: ${error.message}`);
    }
  }

  /**
   * Extract MC (Motor Carrier) number and status from authority data
   * @param {Object} authorityData - The authority data from the API
   * @returns {Object} - { number: string|null, status: string }
   */
  extractMCInfo(authorityData) {
    // This is a placeholder implementation. The actual structure depends on the API response.
    // We assume the API returns an array of authorities or an object with MC/MX fields.
    if (authorityData.authorities && Array.isArray(authorityData.authorities)) {
      const mcAuthority = authorityData.authorities.find(auth => auth.type === 'MC');
      if (mcAuthority) {
        return {
          number: mcAuthority.identifier || null,
          status: mcAuthority.status || 'UNKNOWN'
        };
      }
    }
    // Fallback: try to find MC number in a flat structure
    return {
      number: authorityData.mcNumber || null,
      status: authorityData.mcStatus || 'UNKNOWN'
    };
  }

  /**
   * Extract MX (Mexico-based Carrier) number and status from authority data
   * @param {Object} authorityData - The authority data from the API
   * @returns {Object} - { number: string|null, status: string }
   */
  extractMXInfo(authorityData) {
    if (authorityData.authorities && Array.isArray(authorityData.authorities)) {
      const mxAuthority = authorityData.authorities.find(auth => auth.type === 'MX');
      if (mxAuthority) {
        return {
          number: mxAuthority.identifier || null,
          status: mxAuthority.status || 'UNKNOWN'
        };
      }
    }
    return {
      number: authorityData.mxNumber || null,
      status: authorityData.mxStatus || 'UNKNOWN'
    };
  }
}

module.exports = new USDOTVerificationService();
