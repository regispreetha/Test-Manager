const express = require('express');
const router = express.Router();
const {
  getProjects,
  getProject,
  createProject,
  updateProject,
  deleteProject,
} = require('../controllers/projectController');
const { protect, authorize } = require('../middleware/auth');
const { validateRequest, schemas } = require('../utils/validation');

router.use(protect);

router
  .route('/')
  .get(getProjects)
  .post(authorize('admin', 'manager'), validateRequest(schemas.project), createProject);

router
  .route('/:id')
  .get(getProject)
  .put(authorize('admin', 'manager'), validateRequest(schemas.project), updateProject)
  .delete(authorize('admin'), deleteProject);

module.exports = router;
