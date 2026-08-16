const express = require('express');
const router = express.Router();
const db = require('../utils/db');

// Dashboard summary endpoint
router.get('/summary', async (req, res) => {
  try {
    const summary = await db.getVerificationSummary();
    res.status(200).json({
      success: true,
      data: summary
    });
  } catch (error) {
    console.error('Failed to get verification summary:', error);
    res.status(500).json({
      success: false,
      error: error.message
    });
  }
});

// Dashboard trends endpoint
router.get('/trends', async (req, res) => {
  try {
    const { days = 30 } = req.query;
    const trends = await db.getVerificationTrends(parseInt(days));
    res.status(200).json({
      success: true,
      data: trends
    });
  } catch (error) {
    console.error('Failed to get verification trends:', error);
    res.status(500).json({
      success: false,
      error: error.message
    });
  }
});

module.exports = router;
