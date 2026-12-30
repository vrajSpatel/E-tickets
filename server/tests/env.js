// config.js checks these when it is first imported, so they have to be set before that
process.env.NODE_ENV = 'test';
process.env.JWT_SECRET = 'test-jwt-secret-that-is-long-enough';
process.env.QR_SECRET = 'test-qr-secret-that-is-long-enough';
process.env.EMAIL_ENABLED = 'false';
process.env.PURCHASE_LIMIT = '1000';
process.env.LOG_LEVEL = 'silent';
