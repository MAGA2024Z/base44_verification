const Queue = require('bull');

const verificationQueue = new Queue('vehicle-verification', {
  redis: {
    host: process.env.REDIS_HOST || 'localhost',
    port: process.env.REDIS_PORT || 6379,
    password: process.env.REDIS_PASSWORD || null
  }
});

// Process verification jobs
verificationQueue.process('process-verification', async (job) => {
  try {
    const { base44RecordId, vin, driverInfo, insuranceInfo } = job.data;
    
    // Import the controller function to process the job
    const { processVerificationJob } = require('../controllers/verificationController');
    
    // Process the job
    const result = await processVerificationJob(job.data);
    
    return result;
  } catch (error) {
    console.error('Verification job failed:', error);
    // Update Base44 with error status if we have the record ID
    if (job.data?.base44RecordId) {
      const base44Service = require('../services/base44Service');
      try {
        await base44Service.updateRecord(job.data.base44RecordId, {
          verification_status: 'failed',
          verification_details: { error: error.message },
          last_verified_at: new Date().toISOString()
        });
      } catch (updateError) {
        console.error('Failed to update Base44 record with error status:', updateError);
      }
    }
    throw error; // Let BullMQ handle retries based on configuration
  }
});

// Configure queue settings
verificationQueue.on('completed', (job, result) => {
  console.log(`Verification job ${job.id} completed with result:`, result);
});

verificationQueue.on('failed', (job, err) => {
  console.error(`Verification job ${job.id} failed:`, err.message);
});

module.exports = verificationQueue;
