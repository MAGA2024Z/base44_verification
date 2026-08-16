const BaseVerificationService = require('./baseVerificationService');
const axios = require('axios');

class StateDotVerificationService extends BaseVerificationService {
  constructor() {
    super('StateDotVerification');
    // We'll support multiple states by having a map of state code to service config
    // For now, we'll implement a placeholder that can be replaced with real state APIs
    this.stateServices = {
      // Example: CA: new CaliforniaDotService(),
      // TX: new TexasDotService(),
      // We'll lazy-load or create as needed
    };
    // Default fallback service (can be a mock or a generic API if available)
    this.defaultService = null; // We'll implement a mock for now
  }

  /**
   * Verify the VIN and driver information against state DOT records
   * @param {string} vin - Vehicle Identification Number
   * @param {Object} driverInfo - Driver information (should include state)
   * @returns {Promise<Object>} - Verification result
   */
  async verify(vin, driverInfo) {
    const state = driverInfo.state ? driverInfo.state.toUpperCase() : null;
    if (!state) {
      // If state not provided, we cannot perform state-specific verification
      return {
        success: false,
        error: 'Driver state is required for State DOT verification',
        state: null
      };
    }

    // Get the service for this state, or use fallback/mock
    let service = this.stateServices[state];
    if (!service) {
      // If we don't have a specific state service, use the default (which could be a mock)
      service = this.getDefaultService(state);
    }

    try {
      return await service.verify(vin, driverInfo);
    } catch (error) {
      // If the state-specific service fails, we can log and return a failure
      console.error(`State DOT verification failed for state ${state}:`, error);
      return {
        success: false,
        error: `State DOT verification failed for state ${state}: ${error.message}`,
        state
      };
    }
  }

  /**
   * Get or create a default service for a state (placeholder/mock)
   * In a real implementation, this might use a national API or a commercial aggregator.
   * For MVP, we'll return a mock service that simulates verification.
   * @param {string} state - State code
   * @returns {Object} - A service with a verify method
   */
  getDefaultService(state) {
    // Return a mock service for now
    return {
      verify: async (vin, driverInfo) => {
        // Simulate a delay
        await new Promise(resolve => setTimeout(resolve, 500));
        
        // Mock logic: we'll say verification passes if VIN is not empty and state is provided
        // In reality, we would call an API or check a database.
        const normalizedVin = this.normalizeVin(vin);
        if (!normalizedVin || normalizedVin.length !== 17) {
          return {
            success: false,
            error: 'Invalid VIN',
            state
          };
        }
        
        // Simulate occasional failures for demonstration
        const random = Math.random();
        if (random < 0.1) { // 10% failure rate
          return {
            success: false,
            error: 'State DOT service temporarily unavailable',
            state
          };
        }
        
        // Mock successful response
        return {
          success: true,
          data: {
            state,
            vin: normalizedVin,
            registrationStatus: 'ACTIVE',
            titleStatus: 'CLEAR',
            ownerName: driverInfo.name || 'UNKNOWN',
            registrationExpirationDate: '2027-12-31',
            county: 'UNKNOWN',
            vehicleYear: '2020',
            vehicleMake: 'UNKNOWN',
            vehicleModel: 'UNKNOWN',
            plateNumber: 'UNKNOWN',
            plateType: 'UNKNOWN',
            lastUpdated: new Date().toISOString(),
            rawData: { /* mock raw data */ }
          },
          timestamp: new Date().toISOString()
        };
      }
    };
  }
}

module.exports = new StateDotVerificationService();
