const express = require('express');
const router = express.Router();
const {
  getTestPlans,
  getTestPlan,
  createTestPlan,
  updateTestPlan,
  deleteTestPlan,
} = require('../controllers/testPlanController');
const { protect, authorize } = require('../middleware/auth');
const { validateRequest, schemas } = require('../utils/validation');

router.use(protect);

router
  .route('/')
  .get(getTestPlans)
  .post(authorize('admin', 'manager'), validateRequest(schemas.testPlan), createTestPlan);

router
  .route('/:id')
  .get(getTestPlan)
  .put(authorize('admin', 'manager'), validateRequest(schemas.testPlan), updateTestPlan)
  .delete(authorize('admin', 'manager'), deleteTestPlan);

module.exports = router;
