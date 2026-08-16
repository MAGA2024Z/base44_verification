const express = require('express');
const router = express.Router();
const verificationController = require('../controllers/verificationController');

// Manual verification endpoint (on-demand)
router.post('/manual', verificationController.manualVerification);

// Get verification history
router.get('/history', verificationController.getVerificationHistory);

// Get verification details by ID
router.get('/:id/details', verificationController.getVerificationDetails);

module.exports = router;
