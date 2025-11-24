const Joi = require('joi');

const validateRequest = (schema) => {
  return (req, res, next) => {
    const { error } = schema.validate(req.body, { abortEarly: false });

    if (error) {
      const errors = error.details.map(detail => ({
        field: detail.path.join('.'),
        message: detail.message
      }));

      return res.status(400).json({
        success: false,
        message: 'Validation error',
        errors
      });
    }

    next();
  };
};

// Validation schemas
const schemas = {
  register: Joi.object({
    email: Joi.string().email().required(),
    password: Joi.string().min(6).required(),
    firstName: Joi.string().required(),
    lastName: Joi.string().required(),
    role: Joi.string().valid('admin', 'manager', 'tester').default('tester')
  }),

  login: Joi.object({
    email: Joi.string().email().required(),
    password: Joi.string().required()
  }),

  project: Joi.object({
    name: Joi.string().required(),
    description: Joi.string().allow(''),
    status: Joi.string().valid('active', 'inactive', 'archived').default('active')
  }),

  testCase: Joi.object({
    projectId: Joi.number().integer().required(),
    title: Joi.string().required(),
    description: Joi.string().allow(''),
    preconditions: Joi.string().allow(''),
    steps: Joi.string().required(),
    expectedResults: Joi.string().required(),
    priority: Joi.string().valid('critical', 'high', 'medium', 'low').default('medium'),
    severity: Joi.string().valid('blocker', 'critical', 'major', 'minor', 'trivial').default('major'),
    type: Joi.string().valid('functional', 'integration', 'regression', 'smoke', 'performance', 'security', 'usability').default('functional'),
    automationStatus: Joi.string().valid('automated', 'manual', 'to_automate').default('manual'),
    tags: Joi.string().allow(''),
    estimatedTime: Joi.number().integer().allow(null),
    requirementId: Joi.number().integer().allow(null)
  }),

  testExecution: Joi.object({
    testCaseId: Joi.number().integer().required(),
    testPlanId: Joi.number().integer().allow(null),
    status: Joi.string().valid('passed', 'failed', 'blocked', 'skipped', 'in_progress').required(),
    actualResults: Joi.string().allow(''),
    notes: Joi.string().allow(''),
    executionTime: Joi.number().integer().allow(null),
    environment: Joi.string().allow(''),
    buildVersion: Joi.string().allow('')
  }),

  testPlan: Joi.object({
    projectId: Joi.number().integer().required(),
    name: Joi.string().required(),
    description: Joi.string().allow(''),
    startDate: Joi.date().allow(null),
    endDate: Joi.date().allow(null),
    status: Joi.string().valid('draft', 'active', 'completed', 'archived').default('draft')
  }),

  testSuite: Joi.object({
    projectId: Joi.number().integer().required(),
    name: Joi.string().required(),
    description: Joi.string().allow(''),
    testCaseIds: Joi.array().items(Joi.number().integer()).default([])
  }),

  requirement: Joi.object({
    projectId: Joi.number().integer().required(),
    title: Joi.string().required(),
    description: Joi.string().allow(''),
    type: Joi.string().valid('feature', 'bug', 'enhancement', 'task').default('feature'),
    priority: Joi.string().valid('critical', 'high', 'medium', 'low').default('medium'),
    status: Joi.string().valid('draft', 'approved', 'in_progress', 'completed').default('draft'),
    externalId: Joi.string().allow('')
  })
};

module.exports = {
  validateRequest,
  schemas
};
