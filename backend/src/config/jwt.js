module.exports = {
  secret: process.env.JWT_SECRET || 'dev-only-change-me',
  expiresIn: process.env.JWT_EXPIRES_IN || '7d',
};
