const verificationOrchestrator = require('../services/verificationOrchestrator');
const base44Service = require('../services/base44Service');
const notificationService = require('../services/notificationService');
const db = require('../utils/db');

/**
 * Process a verification job (called by the job queue)
 * @param {Object} jobData - The data from the job queue
 * @returns {Promise<Object>} - The verification result
 */
async function processVerificationJob(jobData) {
  const { base44RecordId, vin, driverInfo, insuranceInfo } = jobData;
  
  try {
    // Perform the verification using our orchestrator
    const verificationResult = await verificationOrchestrator.performFullVerification(
      vin, 
      driverInfo, 
      insuranceInfo
    );

    // Store the verification record in the database
    const verificationRecord = await db.createVerificationRecord({
      base44RecordId,
      vin,
      driverName: driverInfo.name || '',
      driverLicense: driverInfo.licenseNumber || '',
      driverState: driverInfo.state || '',
      insurancePolicy: insuranceInfo.policyNumber || '',
      insuranceProvider: insuranceInfo.provider || '',
      ...verificationResult
    });

    // Update the Base44 record with the verification status
    await base44Service.updateRecord(base44RecordId, {
      verification_status: verificationResult.overallStatus,
      verification_details: verificationResult.verificationDetails,
      last_verified_at: new Date().toISOString()
    });

    // Send notifications based on the verification result
    await notificationService.sendVerificationResult(
      verificationRecord,
      driverInfo,
      insuranceInfo
    );

    return {
      success: true,
      verificationId: verificationRecord.id,
      status: verificationResult.overallStatus
    };
  } catch (error) {
    console.error('Verification job processing failed:', error);
    
    // Even if processing fails, we should still try to update Base44 with error status
    if (base44RecordId) {
      try {
        await base44Service.updateRecord(base44RecordId, {
          verification_status: 'failed',
          verification_details: { error: error.message },
          last_verified_at: new Date().toISOString()
        });
      } catch (updateError) {
        console.error('Failed to update Base44 record with error status:', updateError);
      }
    }
    
    throw error; // Re-throw so the job queue can handle retries
  }
}

/**
 * Manual verification endpoint (for on-demand verification)
 * @param {Object} req - Express request object
 * @param {Object} res - Express response object
 */
async function manualVerification(req, res) {
  try {
    const { vin, driverInfo, insuranceInfo } = req.body;
    
    // Basic validation
    if (!vin) {
      return res.status(400).json({ error: 'VIN is required' });
    }
    
    // Perform verification
    const verificationResult = await verificationOrchestrator.performFullVerification(
      vin, 
      driverInfo || {}, 
      insuranceInfo || {}
    );
    
    // For manual verification, we might not want to store in DB or update Base44
    // Depending on requirements, we could store it for history
    // For now, we'll just return the result
    
    res.status(200).json({
      success: true,
      data: verificationResult
    });
  } catch (error) {
    console.error('Manual verification failed:', error);
    res.status(500).json({
      success: false,
      error: error.message
    });
  }
}

/**
 * Get verification history
 * @param {Object} req - Express request object
 * @param {Object} res - Express response object
 */
async function getVerificationHistory(req, res) {
  try {
    const { limit = 50, offset = 0, status, vin } = req.query;
    
    const filters = {};
    if (status) filters.overall_status = status;
    if (vin) filters.vin = vin;
    
    const { records, total } = await db.getVerificationRecords({
      limit: parseInt(limit),
      offset: parseInt(offset),
      filters
    });
    
    res.status(200).json({
      success: true,
      data: {
        records,
        pagination: {
          total,
          limit: parseInt(limit),
          offset: parseInt(offset)
        }
      }
    });
  } catch (error) {
    console.error('Failed to get verification history:', error);
    res.status(500).json({
      success: false,
      error: error.message
    });
  }
}

/**
 * Get verification details by ID
 * @param {Object} req - Express request object
 * @param {Object} res - Express response object
 */
async function getVerificationDetails(req, res) {
  try {
    const { id } = req.params;
    
    if (!id) {
      return res.status(400).json({ error: 'Verification ID is required' });
    }
    
    const record = await db.getVerificationRecordById(id);
    
    if (!record) {
      return res.status(400).json({ error: 'Verification record not found' });
    }
    
    res.status(200).json({
      success: true,
      data: record
    });
  } catch (error) {
    console.error('Failed to get verification details:', error);
    res.status(500).json({
      success: false,
      error: error.message
    });
  }
}

module.exports = {
  processVerificationJob,
  manualVerification,
  getVerificationHistory,
  getVerificationDetails
};
