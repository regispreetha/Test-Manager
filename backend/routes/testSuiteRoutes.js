const express = require('express');
const router = express.Router();
const {
  getTestSuites,
  getTestSuite,
  createTestSuite,
  updateTestSuite,
  deleteTestSuite,
  addTestCaseToSuite,
  removeTestCaseFromSuite,
} = require('../controllers/testSuiteController');
const { protect, authorize } = require('../middleware/auth');
const { validateRequest, schemas } = require('../utils/validation');

router.use(protect);

router
  .route('/')
  .get(getTestSuites)
  .post(authorize('admin', 'manager'), validateRequest(schemas.testSuite), createTestSuite);

router
  .route('/:id')
  .get(getTestSuite)
  .put(authorize('admin', 'manager'), validateRequest(schemas.testSuite), updateTestSuite)
  .delete(authorize('admin', 'manager'), deleteTestSuite);

router
  .route('/:id/testcases/:testCaseId')
  .post(authorize('admin', 'manager'), addTestCaseToSuite)
  .delete(authorize('admin', 'manager'), removeTestCaseFromSuite);

module.exports = router;
