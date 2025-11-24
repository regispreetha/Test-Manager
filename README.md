# Test Management Tool

A comprehensive test management solution for managing test cases, test execution, and test reporting.

## Features

- **Test Case Management**: Create, edit, delete, and organize test cases
- **Test Execution**: Execute tests and record results with evidence
- **Test Planning**: Create test plans and suites
- **Reporting & Analytics**: Generate comprehensive reports and track metrics
- **User Management**: Role-based access control (Admin, Test Manager, Tester)
- **Integration Ready**: Built with REST API for CI/CD integration

## Tech Stack

### Backend
- Node.js with Express.js
- SQLite/PostgreSQL database
- JWT authentication
- Winston for logging
- Joi for validation

### Frontend
- React.js with Hooks
- React Router for navigation
- Axios for API calls
- Chart.js for analytics
- Tailwind CSS for styling

## Installation

### Prerequisites
- Node.js (v16 or higher)
- npm or yarn

### Setup Instructions

1. **Clone the repository**
   ```bash
   git clone <repository-url>
   cd Test-Manager
   ```

2. **Install dependencies**
   ```bash
   npm run install-all
   ```

3. **Configure environment variables**

   Create a `.env` file in the `backend` directory:
   ```env
   PORT=5000
   NODE_ENV=development
   JWT_SECRET=your-secret-key-here
   JWT_EXPIRE=24h
   DB_TYPE=sqlite
   DB_PATH=./database/testmanager.db
   # For PostgreSQL (optional)
   # DB_TYPE=postgres
   # DB_HOST=localhost
   # DB_PORT=5432
   # DB_NAME=testmanager
   # DB_USER=postgres
   # DB_PASSWORD=password
   ```

4. **Run database migrations**
   ```bash
   npm run migrate
   ```

5. **Seed sample data (optional)**
   ```bash
   npm run seed
   ```

6. **Start the application**

   Development mode (both frontend and backend):
   ```bash
   npm run dev
   ```

   Or run separately:
   ```bash
   # Terminal 1 - Backend
   npm run server

   # Terminal 2 - Frontend
   npm run client
   ```

7. **Access the application**
   - Frontend: http://localhost:3000
   - Backend API: http://localhost:5000

## Default Credentials

After seeding the database:
- **Admin**: admin@example.com / admin123
- **Test Manager**: manager@example.com / manager123
- **Tester**: tester@example.com / tester123

## API Documentation

### Authentication
- `POST /api/auth/register` - Register new user
- `POST /api/auth/login` - Login user
- `GET /api/auth/me` - Get current user

### Projects
- `GET /api/projects` - Get all projects
- `POST /api/projects` - Create project
- `GET /api/projects/:id` - Get project by ID
- `PUT /api/projects/:id` - Update project
- `DELETE /api/projects/:id` - Delete project

### Test Cases
- `GET /api/testcases` - Get all test cases
- `POST /api/testcases` - Create test case
- `GET /api/testcases/:id` - Get test case by ID
- `PUT /api/testcases/:id` - Update test case
- `DELETE /api/testcases/:id` - Delete test case
- `POST /api/testcases/bulk-delete` - Bulk delete test cases

### Test Executions
- `GET /api/executions` - Get all executions
- `POST /api/executions` - Create execution
- `GET /api/executions/:id` - Get execution by ID
- `PUT /api/executions/:id` - Update execution
- `POST /api/executions/:id/attachments` - Upload attachment

### Test Plans
- `GET /api/testplans` - Get all test plans
- `POST /api/testplans` - Create test plan
- `GET /api/testplans/:id` - Get test plan by ID
- `PUT /api/testplans/:id` - Update test plan
- `DELETE /api/testplans/:id` - Delete test plan

### Test Suites
- `GET /api/testsuites` - Get all test suites
- `POST /api/testsuites` - Create test suite
- `GET /api/testsuites/:id` - Get test suite by ID
- `PUT /api/testsuites/:id` - Update test suite
- `DELETE /api/testsuites/:id` - Delete test suite

### Reports
- `GET /api/reports/metrics` - Get test metrics
- `GET /api/reports/execution-summary` - Get execution summary
- `GET /api/reports/coverage` - Get test coverage
- `GET /api/reports/trends` - Get historical trends
- `POST /api/reports/export` - Export report (PDF/Excel/HTML)

### Requirements
- `GET /api/requirements` - Get all requirements
- `POST /api/requirements` - Create requirement
- `GET /api/requirements/:id` - Get requirement by ID
- `PUT /api/requirements/:id` - Update requirement
- `DELETE /api/requirements/:id` - Delete requirement

## Project Structure

```
Test-Manager/
├── backend/
│   ├── config/           # Configuration files
│   ├── controllers/      # Route controllers
│   ├── middleware/       # Custom middleware
│   ├── models/           # Database models
│   ├── routes/           # API routes
│   ├── utils/            # Utility functions
│   ├── migrations/       # Database migrations
│   ├── database/         # SQLite database files
│   ├── uploads/          # Uploaded files
│   └── server.js         # Entry point
├── frontend/
│   ├── public/           # Static files
│   ├── src/
│   │   ├── components/   # React components
│   │   ├── pages/        # Page components
│   │   ├── services/     # API services
│   │   ├── context/      # React context
│   │   ├── utils/        # Utility functions
│   │   └── App.js        # Main app component
│   └── package.json
├── package.json
└── README.md
```

## Testing

Run backend tests:
```bash
npm test
```

## Database Migration

The application uses a custom migration system. Migration files are in `backend/migrations/`.

To create a new migration:
1. Create a new file in `backend/migrations/` following the naming pattern
2. Run: `npm run migrate`

## Backup and Restore

### Backup
```bash
cp backend/database/testmanager.db backup/testmanager_backup_$(date +%Y%m%d).db
```

### Restore
```bash
cp backup/testmanager_backup_YYYYMMDD.db backend/database/testmanager.db
```

## Security Considerations

- JWT tokens are used for authentication
- Passwords are hashed using bcrypt
- Input validation using Joi
- SQL injection prevention through parameterized queries
- CORS configured for security
- Rate limiting on API endpoints
- File upload restrictions

## Integration

### CI/CD Integration
The REST API can be integrated with CI/CD pipelines. Example with cURL:

```bash
# Login
TOKEN=$(curl -X POST http://localhost:5000/api/auth/login \
  -H "Content-Type: application/json" \
  -d '{"email":"admin@example.com","password":"admin123"}' \
  | jq -r '.token')

# Create test execution
curl -X POST http://localhost:5000/api/executions \
  -H "Authorization: Bearer $TOKEN" \
  -H "Content-Type: application/json" \
  -d '{
    "testCaseId": 1,
    "status": "passed",
    "executedBy": 1,
    "notes": "Automated test execution"
  }'
```

### Jira Integration
Use webhooks and the API to sync test cases with Jira issues.

### GitHub Integration
Use GitHub Actions to trigger test executions and update results.

## Contributing

1. Fork the repository
2. Create a feature branch
3. Commit your changes
4. Push to the branch
5. Create a Pull Request

## License

MIT License - feel free to use this project for your needs.

## Support

For issues and questions, please create an issue in the repository.
