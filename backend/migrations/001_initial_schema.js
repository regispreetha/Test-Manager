const { run } = require('../config/database');

const up = async () => {
  const dbType = process.env.DB_TYPE || 'sqlite';
  const autoIncrement = dbType === 'sqlite' ? 'AUTOINCREMENT' : 'SERIAL';
  const timestamp = dbType === 'sqlite' ? 'DATETIME DEFAULT CURRENT_TIMESTAMP' : 'TIMESTAMP DEFAULT CURRENT_TIMESTAMP';

  // Users table
  await run(`
    CREATE TABLE IF NOT EXISTS users (
      id INTEGER PRIMARY KEY ${autoIncrement},
      email VARCHAR(255) UNIQUE NOT NULL,
      password VARCHAR(255) NOT NULL,
      firstName VARCHAR(100) NOT NULL,
      lastName VARCHAR(100) NOT NULL,
      role VARCHAR(20) DEFAULT 'tester' CHECK(role IN ('admin', 'manager', 'tester')),
      isActive BOOLEAN DEFAULT 1,
      createdAt ${timestamp},
      updatedAt ${timestamp}
    )
  `);

  // Projects table
  await run(`
    CREATE TABLE IF NOT EXISTS projects (
      id INTEGER PRIMARY KEY ${autoIncrement},
      name VARCHAR(255) NOT NULL,
      description TEXT,
      status VARCHAR(20) DEFAULT 'active' CHECK(status IN ('active', 'inactive', 'archived')),
      createdBy INTEGER,
      createdAt ${timestamp},
      updatedAt ${timestamp},
      FOREIGN KEY (createdBy) REFERENCES users(id) ON DELETE SET NULL
    )
  `);

  // Requirements table
  await run(`
    CREATE TABLE IF NOT EXISTS requirements (
      id INTEGER PRIMARY KEY ${autoIncrement},
      projectId INTEGER NOT NULL,
      title VARCHAR(255) NOT NULL,
      description TEXT,
      type VARCHAR(20) DEFAULT 'feature' CHECK(type IN ('feature', 'bug', 'enhancement', 'task')),
      priority VARCHAR(20) DEFAULT 'medium' CHECK(priority IN ('critical', 'high', 'medium', 'low')),
      status VARCHAR(20) DEFAULT 'draft' CHECK(status IN ('draft', 'approved', 'in_progress', 'completed')),
      externalId VARCHAR(100),
      createdBy INTEGER,
      createdAt ${timestamp},
      updatedAt ${timestamp},
      FOREIGN KEY (projectId) REFERENCES projects(id) ON DELETE CASCADE,
      FOREIGN KEY (createdBy) REFERENCES users(id) ON DELETE SET NULL
    )
  `);

  // Test cases table
  await run(`
    CREATE TABLE IF NOT EXISTS testCases (
      id INTEGER PRIMARY KEY ${autoIncrement},
      projectId INTEGER NOT NULL,
      title VARCHAR(255) NOT NULL,
      description TEXT,
      preconditions TEXT,
      steps TEXT NOT NULL,
      expectedResults TEXT NOT NULL,
      priority VARCHAR(20) DEFAULT 'medium' CHECK(priority IN ('critical', 'high', 'medium', 'low')),
      severity VARCHAR(20) DEFAULT 'major' CHECK(severity IN ('blocker', 'critical', 'major', 'minor', 'trivial')),
      type VARCHAR(20) DEFAULT 'functional' CHECK(type IN ('functional', 'integration', 'regression', 'smoke', 'performance', 'security', 'usability')),
      automationStatus VARCHAR(20) DEFAULT 'manual' CHECK(automationStatus IN ('automated', 'manual', 'to_automate')),
      tags TEXT,
      estimatedTime INTEGER,
      requirementId INTEGER,
      version INTEGER DEFAULT 1,
      createdBy INTEGER,
      createdAt ${timestamp},
      updatedAt ${timestamp},
      FOREIGN KEY (projectId) REFERENCES projects(id) ON DELETE CASCADE,
      FOREIGN KEY (requirementId) REFERENCES requirements(id) ON DELETE SET NULL,
      FOREIGN KEY (createdBy) REFERENCES users(id) ON DELETE SET NULL
    )
  `);

  // Test plans table
  await run(`
    CREATE TABLE IF NOT EXISTS testPlans (
      id INTEGER PRIMARY KEY ${autoIncrement},
      projectId INTEGER NOT NULL,
      name VARCHAR(255) NOT NULL,
      description TEXT,
      startDate DATE,
      endDate DATE,
      status VARCHAR(20) DEFAULT 'draft' CHECK(status IN ('draft', 'active', 'completed', 'archived')),
      createdBy INTEGER,
      createdAt ${timestamp},
      updatedAt ${timestamp},
      FOREIGN KEY (projectId) REFERENCES projects(id) ON DELETE CASCADE,
      FOREIGN KEY (createdBy) REFERENCES users(id) ON DELETE SET NULL
    )
  `);

  // Test suites table
  await run(`
    CREATE TABLE IF NOT EXISTS testSuites (
      id INTEGER PRIMARY KEY ${autoIncrement},
      projectId INTEGER NOT NULL,
      name VARCHAR(255) NOT NULL,
      description TEXT,
      createdBy INTEGER,
      createdAt ${timestamp},
      updatedAt ${timestamp},
      FOREIGN KEY (projectId) REFERENCES projects(id) ON DELETE CASCADE,
      FOREIGN KEY (createdBy) REFERENCES users(id) ON DELETE SET NULL
    )
  `);

  // Test suite test cases (many-to-many relationship)
  await run(`
    CREATE TABLE IF NOT EXISTS testSuiteTestCases (
      id INTEGER PRIMARY KEY ${autoIncrement},
      testSuiteId INTEGER NOT NULL,
      testCaseId INTEGER NOT NULL,
      orderIndex INTEGER DEFAULT 0,
      createdAt ${timestamp},
      FOREIGN KEY (testSuiteId) REFERENCES testSuites(id) ON DELETE CASCADE,
      FOREIGN KEY (testCaseId) REFERENCES testCases(id) ON DELETE CASCADE,
      UNIQUE(testSuiteId, testCaseId)
    )
  `);

  // Test executions table
  await run(`
    CREATE TABLE IF NOT EXISTS testExecutions (
      id INTEGER PRIMARY KEY ${autoIncrement},
      testCaseId INTEGER NOT NULL,
      testPlanId INTEGER,
      status VARCHAR(20) NOT NULL CHECK(status IN ('passed', 'failed', 'blocked', 'skipped', 'in_progress')),
      actualResults TEXT,
      notes TEXT,
      executionTime INTEGER,
      environment VARCHAR(100),
      buildVersion VARCHAR(100),
      executedBy INTEGER,
      executedAt ${timestamp},
      createdAt ${timestamp},
      FOREIGN KEY (testCaseId) REFERENCES testCases(id) ON DELETE CASCADE,
      FOREIGN KEY (testPlanId) REFERENCES testPlans(id) ON DELETE SET NULL,
      FOREIGN KEY (executedBy) REFERENCES users(id) ON DELETE SET NULL
    )
  `);

  // Test execution attachments table
  await run(`
    CREATE TABLE IF NOT EXISTS testExecutionAttachments (
      id INTEGER PRIMARY KEY ${autoIncrement},
      executionId INTEGER NOT NULL,
      fileName VARCHAR(255) NOT NULL,
      filePath VARCHAR(500) NOT NULL,
      fileType VARCHAR(100),
      fileSize INTEGER,
      uploadedBy INTEGER,
      createdAt ${timestamp},
      FOREIGN KEY (executionId) REFERENCES testExecutions(id) ON DELETE CASCADE,
      FOREIGN KEY (uploadedBy) REFERENCES users(id) ON DELETE SET NULL
    )
  `);

  // Test case history table (for versioning)
  await run(`
    CREATE TABLE IF NOT EXISTS testCaseHistory (
      id INTEGER PRIMARY KEY ${autoIncrement},
      testCaseId INTEGER NOT NULL,
      version INTEGER NOT NULL,
      title VARCHAR(255) NOT NULL,
      description TEXT,
      preconditions TEXT,
      steps TEXT NOT NULL,
      expectedResults TEXT NOT NULL,
      priority VARCHAR(20),
      severity VARCHAR(20),
      type VARCHAR(20),
      automationStatus VARCHAR(20),
      tags TEXT,
      estimatedTime INTEGER,
      modifiedBy INTEGER,
      createdAt ${timestamp},
      FOREIGN KEY (testCaseId) REFERENCES testCases(id) ON DELETE CASCADE,
      FOREIGN KEY (modifiedBy) REFERENCES users(id) ON DELETE SET NULL
    )
  `);

  console.log('✅ Initial schema migration completed successfully');
};

const down = async () => {
  const tables = [
    'testCaseHistory',
    'testExecutionAttachments',
    'testExecutions',
    'testSuiteTestCases',
    'testSuites',
    'testPlans',
    'testCases',
    'requirements',
    'projects',
    'users'
  ];

  for (const table of tables) {
    await run(`DROP TABLE IF EXISTS ${table}`);
  }

  console.log('✅ Initial schema rollback completed');
};

module.exports = { up, down };
