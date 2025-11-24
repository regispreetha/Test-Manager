const express = require('express');
const router = express.Router();
const {
  getMetrics,
  getExecutionSummary,
  getTestCoverage,
  getTrends,
  exportReport,
} = require('../controllers/reportController');
const { protect } = require('../middleware/auth');

router.use(protect);

router.get('/metrics', getMetrics);
router.get('/execution-summary', getExecutionSummary);
router.get('/coverage', getTestCoverage);
router.get('/trends', getTrends);
router.post('/export', exportReport);

module.exports = router;
