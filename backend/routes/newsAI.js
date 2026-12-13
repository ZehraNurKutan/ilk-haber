const express = require('express');
const rateLimit = require('express-rate-limit');
const { summarize, generateTags } = require('../controllers/newsAIController');

const router = express.Router();

const aiRateLimiter = rateLimit({
  windowMs: 60 * 1000,
  max: 10,
  message: { error: 'Çok fazla istek attınız. Lütfen daha sonra tekrar deneyin.' },
  standardHeaders: true,
  legacyHeaders: false
});

router.post('/:id/summarize', aiRateLimiter, summarize);
router.post('/:id/generate-tags', aiRateLimiter, generateTags);

module.exports = router;
