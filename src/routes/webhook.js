const express = require('express');
const router = express.Router();
const { verifyBase44Signature } = require('../middleware/webhookSecurity');
const { processVerificationJob } = require('../controllers/verificationController');

// Webhook endpoint for Base44 entity create/update/delete events
router.post('/base44-verification', verifyBase44Signature, async (req, res) => {
  try {
    const { recordId, vin, driverInfo, insuranceInfo } = req.body;

    // Basic validation
    if (!recordId || !vin) {
      return res.status(400).json({ 
        error: 'Missing required fields: recordId and vin are required' 
      });
    }

    // Process the verification job in the background
    setImmediate(() => {
      processVerificationJob({
        base44RecordId: recordId,
        vin,
        driverInfo: driverInfo || {},
        insuranceInfo: insuranceInfo || {}
      }).catch(err => {
        // We already handle errors in processVerificationJob, but just in case
        console.error('Error in verification job:', err);
      });
    });

    res.status(202).json({ 
      message: 'Verification job queued successfully',
      jobId: Math.random().toString(36).substr(2, 9) // Generate a simple job ID for now
    });
  } catch (error) {
    console.error('Webhook processing error:', error);
    res.status(500).json({ 
      error: 'Internal server error',
      message: process.env.NODE_ENV === 'development' ? error.message : undefined
    });
  }
});

module.exports = router;
