require('dotenv').config();
const bcrypt = require('bcryptjs');
const { initializeDatabase, run } = require('../config/database');
const logger = require('../utils/logger');

const seedData = async () => {
  try {
    console.log('Starting database seeding...');

    await initializeDatabase();
    console.log('Database connection established');

    // Hash password for all users
    const hashedPassword = await bcrypt.hash('admin123', 10);
    const hashedPassword2 = await bcrypt.hash('manager123', 10);
    const hashedPassword3 = await bcrypt.hash('tester123', 10);

    // Insert users
    console.log('Seeding users...');
    const admin = await run(`
      INSERT INTO users (email, password, firstName, lastName, role)
      VALUES (?, ?, ?, ?, ?)
    `, ['admin@example.com', hashedPassword, 'Admin', 'User', 'admin']);

    const manager = await run(`
      INSERT INTO users (email, password, firstName, lastName, role)
      VALUES (?, ?, ?, ?, ?)
    `, ['manager@example.com', hashedPassword2, 'Test', 'Manager', 'manager']);

    const tester = await run(`
      INSERT INTO users (email, password, firstName, lastName, role)
      VALUES (?, ?, ?, ?, ?)
    `, ['tester@example.com', hashedPassword3, 'John', 'Tester', 'tester']);

    // Insert projects
    console.log('Seeding projects...');
    const project1 = await run(`
      INSERT INTO projects (name, description, status, createdBy)
      VALUES (?, ?, ?, ?)
    `, ['E-commerce Platform', 'Main e-commerce web application', 'active', admin.lastID]);

    const project2 = await run(`
      INSERT INTO projects (name, description, status, createdBy)
      VALUES (?, ?, ?, ?)
    `, ['Mobile App', 'iOS and Android mobile applications', 'active', admin.lastID]);

    // Insert requirements
    console.log('Seeding requirements...');
    const req1 = await run(`
      INSERT INTO requirements (projectId, title, description, type, priority, status, externalId, createdBy)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?)
    `, [
      project1.lastID,
      'User Registration',
      'Users should be able to register with email and password',
      'feature',
      'high',
      'approved',
      'REQ-001',
      admin.lastID
    ]);

    const req2 = await run(`
      INSERT INTO requirements (projectId, title, description, type, priority, status, externalId, createdBy)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?)
    `, [
      project1.lastID,
      'Shopping Cart',
      'Users should be able to add products to cart',
      'feature',
      'high',
      'approved',
      'REQ-002',
      admin.lastID
    ]);

    // Insert test cases
    console.log('Seeding test cases...');
    const tc1 = await run(`
      INSERT INTO testCases (projectId, title, description, preconditions, steps, expectedResults, priority, severity, type, automationStatus, tags, estimatedTime, requirementId, createdBy)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `, [
      project1.lastID,
      'Verify user registration with valid data',
      'Test that users can successfully register with valid credentials',
      'User is on registration page',
      '1. Enter valid email\n2. Enter valid password (min 6 characters)\n3. Enter matching confirmation password\n4. Click Register button',
      'User account is created successfully\nUser is redirected to dashboard\nWelcome email is sent',
      'critical',
      'blocker',
      'functional',
      'to_automate',
      'registration,smoke',
      10,
      req1.lastID,
      admin.lastID
    ]);

    const tc2 = await run(`
      INSERT INTO testCases (projectId, title, description, preconditions, steps, expectedResults, priority, severity, type, automationStatus, tags, estimatedTime, requirementId, createdBy)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `, [
      project1.lastID,
      'Verify registration with existing email',
      'Test that system prevents duplicate email registration',
      'User is on registration page\nEmail already exists in system',
      '1. Enter existing email\n2. Enter valid password\n3. Click Register button',
      'Error message is displayed: "Email already registered"\nUser remains on registration page\nNo duplicate account is created',
      'high',
      'major',
      'functional',
      'manual',
      'registration,negative',
      5,
      req1.lastID,
      admin.lastID
    ]);

    const tc3 = await run(`
      INSERT INTO testCases (projectId, title, description, preconditions, steps, expectedResults, priority, severity, type, automationStatus, tags, estimatedTime, requirementId, createdBy)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `, [
      project1.lastID,
      'Add product to cart',
      'Test that users can add products to shopping cart',
      'User is logged in\nUser is on product listing page',
      '1. Click on a product\n2. Select quantity\n3. Click "Add to Cart" button',
      'Product is added to cart\nCart icon shows updated quantity\nSuccess message is displayed',
      'high',
      'major',
      'functional',
      'automated',
      'cart,smoke',
      8,
      req2.lastID,
      admin.lastID
    ]);

    // Insert test plan
    console.log('Seeding test plans...');
    const plan1 = await run(`
      INSERT INTO testPlans (projectId, name, description, startDate, endDate, status, createdBy)
      VALUES (?, ?, ?, ?, ?, ?, ?)
    `, [
      project1.lastID,
      'Sprint 1 Testing',
      'Test plan for Sprint 1 user registration features',
      new Date().toISOString(),
      new Date(Date.now() + 14 * 24 * 60 * 60 * 1000).toISOString(),
      'active',
      manager.lastID
    ]);

    // Insert test suite
    console.log('Seeding test suites...');
    const suite1 = await run(`
      INSERT INTO testSuites (projectId, name, description, createdBy)
      VALUES (?, ?, ?, ?)
    `, [
      project1.lastID,
      'Registration Test Suite',
      'All test cases related to user registration',
      manager.lastID
    ]);

    // Link test cases to suite
    await run(`
      INSERT INTO testSuiteTestCases (testSuiteId, testCaseId, orderIndex)
      VALUES (?, ?, ?)
    `, [suite1.lastID, tc1.lastID, 1]);

    await run(`
      INSERT INTO testSuiteTestCases (testSuiteId, testCaseId, orderIndex)
      VALUES (?, ?, ?)
    `, [suite1.lastID, tc2.lastID, 2]);

    // Insert test executions
    console.log('Seeding test executions...');
    await run(`
      INSERT INTO testExecutions (testCaseId, testPlanId, status, actualResults, notes, executionTime, environment, buildVersion, executedBy)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
    `, [
      tc1.lastID,
      plan1.lastID,
      'passed',
      'User registered successfully and received welcome email',
      'All steps executed as expected',
      9,
      'QA Environment',
      'v1.0.0',
      tester.lastID
    ]);

    await run(`
      INSERT INTO testExecutions (testCaseId, testPlanId, status, actualResults, notes, executionTime, environment, buildVersion, executedBy)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
    `, [
      tc2.lastID,
      plan1.lastID,
      'passed',
      'Error message displayed correctly',
      'Validation working as expected',
      4,
      'QA Environment',
      'v1.0.0',
      tester.lastID
    ]);

    await run(`
      INSERT INTO testExecutions (testCaseId, testPlanId, status, actualResults, notes, executionTime, environment, buildVersion, executedBy)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
    `, [
      tc3.lastID,
      plan1.lastID,
      'failed',
      'Cart quantity not updating correctly',
      'Bug reported: CART-123',
      12,
      'QA Environment',
      'v1.0.0',
      tester.lastID
    ]);

    console.log('✅ Database seeded successfully!');
    console.log('\nDefault credentials:');
    console.log('Admin: admin@example.com / admin123');
    console.log('Manager: manager@example.com / manager123');
    console.log('Tester: tester@example.com / tester123');

    process.exit(0);
  } catch (error) {
    console.error('❌ Seeding failed:', error);
    logger.error('Seeding error:', error);
    process.exit(1);
  }
};

seedData();
