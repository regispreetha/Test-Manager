const express = require('express');
const router = express.Router();
const {
  getTestExecutions,
  getTestExecution,
  createTestExecution,
  updateTestExecution,
  deleteTestExecution,
  uploadAttachment,
  deleteAttachment,
} = require('../controllers/testExecutionController');
const { protect, authorize } = require('../middleware/auth');
const { validateRequest, schemas } = require('../utils/validation');
const upload = require('../middleware/upload');

router.use(protect);

router
  .route('/')
  .get(getTestExecutions)
  .post(validateRequest(schemas.testExecution), createTestExecution);

router
  .route('/:id')
  .get(getTestExecution)
  .put(validateRequest(schemas.testExecution), updateTestExecution)
  .delete(authorize('admin', 'manager'), deleteTestExecution);

router.post('/:id/attachments', upload.single('file'), uploadAttachment);
router.delete('/:id/attachments/:attachmentId', deleteAttachment);

module.exports = router;
