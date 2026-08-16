const BaseVerificationService = require('./baseVerificationService');
const usdotService = require('./usdotVerification');
const stateDotService = require('./stateDotVerification');
const insuranceService = require('./insuranceVerification');

class VerificationOrchestrator extends BaseVerificationService {
  constructor(usdotService, stateDotService, insuranceService) {
    super('VerificationOrchestrator');
    this.usdotService = usdotService;
    this.stateDotService = stateDotService;
    this.insuranceService = insuranceService;
  }

  /**
   * Perform full verification by running all three services in parallel
   * @param {string} vin - Vehicle Identification Number
   * @param {Object} driverInfo - Driver information (name, licenseNumber, state)
   * @param {Object} insuranceInfo - Insurance information (policyNumber, provider, etc.)
   * @returns {Promise<Object>} - Combined verification result
   */
  async performFullVerification(vin, driverInfo, insuranceInfo) {
    try {
      // Execute all verifications in parallel with individual error handling
      const [usdotResult, stateDotResult, insuranceResult] = await Promise.allSettled([
        this.usdotService.verify(vin, driverInfo),
        this.stateDotService.verify(vin, driverInfo),
        this.insuranceService.verify(vin, insuranceInfo)
      ]);

      // Process results, handling individual service failures gracefully
      const verificationDetails = {
        usdot: this.processServiceResult(usdotResult),
        stateDot: this.processServiceResult(stateDotResult),
        insurance: this.processServiceResult(insuranceResult)
      };

      // Determine overall status based on business rules
      const overallStatus = this.calculateOverallStatus(verificationDetails);

      return {
        verificationDetails,
        overallStatus,
        timestamp: new Date().toISOString()
      };
    } catch (error) {
      throw new Error(`Verification orchestration failed: ${error.message}`);
    }
  }

  /**
   * Process a Promise.allSettled result
   * @param {PromiseSettledResult<Object>} result - The settled promise result
   * @returns {Object} - Processed result with success flag and data/error
   */
  processServiceResult(result) {
    if (result.status === 'fulfilled') {
      return {
        success: true,
        data: result.value,
        timestamp: new Date().toISOString()
      };
    } else {
      return {
        success: false,
        error: result.reason?.message || 'Unknown error',
        timestamp: new Date().toISOString()
      };
    }
  }

  /**
   * Calculate overall verification status based on individual service results
   * Business rules:
   * - All three services must succeed for 'verified'
   * - If either USDOT or State DOT fails, mark as 'failed' (core services)
   * - If only insurance fails but core services pass, mark as 'partial'
   * @param {Object} details - The verification details from each service
   * @returns {string} - Overall status ('verified', 'failed', 'partial', 'pending')
   */
  calculateOverallStatus(details) {
    const usdotSuccess = details.usdot.success;
    const stateDotSuccess = details.stateDot.success;
    const insuranceSuccess = details.insurance.success;

    // All services passed
    if (usdotSuccess && stateDotSuccess && insuranceSuccess) {
      return 'verified';
    }
    
    // Core services (USDOT or State DOT) failed -> overall failure
    if (!usdotSuccess || !stateDotSuccess) {
      return 'failed';
    }
    
    // Only insurance failed -> partial verification
    if (usdotSuccess && stateDotSuccess && !insuranceSuccess) {
      return 'partial';
    }
    
    // Default to pending for any other state (should not happen with our logic)
    return 'pending';
  }
}

// Create and export an instance of the orchestrator with the required services
module.exports = new VerificationOrchestrator(usdotService, stateDotService, insuranceService);
