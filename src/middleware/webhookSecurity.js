const crypto = require('crypto');

/**
 * Verify webhook signature from Base44
 * @param {Object} req - Express request object
 * @param {Object} res - Express response object
 * @param {Function} next - Next middleware function
 */
function verifyBase44Signature(req, res, next) {
  const signature = req.headers['x-base44-signature'];
  if (!signature) {
    return res.status(401).json({ error: 'Missing webhook signature' });
  }

  // In development, if the secret is the placeholder, we skip the check for ease of testing
  if (process.env.NODE_ENV === 'development' && process.env.BASE44_WEBHOOK_SECRET === 'your_webhook_shared_secret') {
    return next();
  }

  const hmac = crypto.createHmac('sha256', process.env.BASE44_WEBHOOK_SECRET);
  hmac.update(JSON.stringify(req.body));
  const expectedSignature = hmac.digest('hex');

  // Use timing-safe comparison to prevent timing attacks
  if (!crypto.timingSafeEqual(Buffer.from(signature), Buffer.from(expectedSignature))) {
    return res.status(401).json({ error: 'Invalid webhook signature' });
  }

  next();
}

module.exports = { verifyBase44Signature };
