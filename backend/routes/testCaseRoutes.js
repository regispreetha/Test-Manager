const express = require('express');
const router = express.Router();
const {
  getTestCases,
  getTestCase,
  createTestCase,
  updateTestCase,
  deleteTestCase,
  bulkDeleteTestCases,
  getTestCaseHistory,
} = require('../controllers/testCaseController');
const { protect, authorize } = require('../middleware/auth');
const { validateRequest, schemas } = require('../utils/validation');

router.use(protect);

router.route('/').get(getTestCases).post(validateRequest(schemas.testCase), createTestCase);

router.post('/bulk-delete', authorize('admin', 'manager'), bulkDeleteTestCases);

router
  .route('/:id')
  .get(getTestCase)
  .put(validateRequest(schemas.testCase), updateTestCase)
  .delete(authorize('admin', 'manager'), deleteTestCase);

router.get('/:id/history', getTestCaseHistory);

module.exports = router;
