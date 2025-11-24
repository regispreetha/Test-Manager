const express = require('express');
const router = express.Router();
const {
  getRequirements,
  getRequirement,
  createRequirement,
  updateRequirement,
  deleteRequirement,
  getTraceabilityMatrix,
} = require('../controllers/requirementController');
const { protect, authorize } = require('../middleware/auth');
const { validateRequest, schemas } = require('../utils/validation');

router.use(protect);

router
  .route('/')
  .get(getRequirements)
  .post(authorize('admin', 'manager'), validateRequest(schemas.requirement), createRequirement);

router.get('/traceability/:projectId', getTraceabilityMatrix);

router
  .route('/:id')
  .get(getRequirement)
  .put(authorize('admin', 'manager'), validateRequest(schemas.requirement), updateRequirement)
  .delete(authorize('admin'), deleteRequirement);

module.exports = router;
