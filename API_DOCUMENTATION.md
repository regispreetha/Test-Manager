# Test Manager API Documentation

## Base URL
```
http://localhost:5000/api
```

## Authentication

All protected endpoints require a JWT token in the Authorization header:
```
Authorization: Bearer <token>
```

### Register User
**POST** `/auth/register`

Request:
```json
{
  "email": "user@example.com",
  "password": "password123",
  "firstName": "John",
  "lastName": "Doe",
  "role": "tester"
}
```

Response:
```json
{
  "success": true,
  "data": {
    "user": {
      "id": 1,
      "email": "user@example.com",
      "firstName": "John",
      "lastName": "Doe",
      "role": "tester"
    },
    "token": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9..."
  }
}
```

### Login
**POST** `/auth/login`

Request:
```json
{
  "email": "user@example.com",
  "password": "password123"
}
```

Response: Same as register

### Get Current User
**GET** `/auth/me`

Response:
```json
{
  "success": true,
  "data": {
    "id": 1,
    "email": "user@example.com",
    "firstName": "John",
    "lastName": "Doe",
    "role": "tester"
  }
}
```

## Projects

### Get All Projects
**GET** `/projects`

Query Parameters:
- `status` (optional): Filter by status (active, inactive, archived)
- `search` (optional): Search in name and description

Response:
```json
{
  "success": true,
  "count": 2,
  "data": [
    {
      "id": 1,
      "name": "Project Name",
      "description": "Project description",
      "status": "active",
      "createdBy": 1,
      "createdByName": "John Doe",
      "createdAt": "2024-01-01T00:00:00.000Z"
    }
  ]
}
```

### Get Single Project
**GET** `/projects/:id`

### Create Project
**POST** `/projects`

**Required Role:** Admin, Manager

Request:
```json
{
  "name": "New Project",
  "description": "Project description",
  "status": "active"
}
```

### Update Project
**PUT** `/projects/:id`

**Required Role:** Admin, Manager

### Delete Project
**DELETE** `/projects/:id`

**Required Role:** Admin

## Test Cases

### Get All Test Cases
**GET** `/testcases`

Query Parameters:
- `projectId`: Filter by project
- `priority`: Filter by priority (critical, high, medium, low)
- `type`: Filter by type
- `automationStatus`: Filter by automation status
- `search`: Search in title, description, tags

### Get Single Test Case
**GET** `/testcases/:id`

Response includes execution history.

### Create Test Case
**POST** `/testcases`

Request:
```json
{
  "projectId": 1,
  "title": "Test Case Title",
  "description": "Description",
  "preconditions": "Prerequisites",
  "steps": "1. Step one\n2. Step two",
  "expectedResults": "Expected outcome",
  "priority": "high",
  "severity": "major",
  "type": "functional",
  "automationStatus": "manual",
  "tags": "smoke,regression",
  "estimatedTime": 15,
  "requirementId": 1
}
```

### Update Test Case
**PUT** `/testcases/:id`

Automatically creates version history.

### Delete Test Case
**DELETE** `/testcases/:id`

**Required Role:** Admin, Manager

### Bulk Delete Test Cases
**POST** `/testcases/bulk-delete`

**Required Role:** Admin, Manager

Request:
```json
{
  "ids": [1, 2, 3]
}
```

### Get Test Case History
**GET** `/testcases/:id/history`

## Test Executions

### Get All Executions
**GET** `/executions`

Query Parameters:
- `testCaseId`: Filter by test case
- `testPlanId`: Filter by test plan
- `status`: Filter by status
- `executedBy`: Filter by user

### Create Execution
**POST** `/executions`

Request:
```json
{
  "testCaseId": 1,
  "testPlanId": 1,
  "status": "passed",
  "actualResults": "Test passed successfully",
  "notes": "No issues",
  "executionTime": 10,
  "environment": "QA",
  "buildVersion": "v1.0.0"
}
```

### Upload Attachment
**POST** `/executions/:id/attachments`

Content-Type: multipart/form-data

Form Data:
- `file`: File to upload

### Delete Attachment
**DELETE** `/executions/:id/attachments/:attachmentId`

## Test Plans

### Get All Test Plans
**GET** `/testplans`

### Create Test Plan
**POST** `/testplans`

**Required Role:** Admin, Manager

Request:
```json
{
  "projectId": 1,
  "name": "Sprint 1 Testing",
  "description": "Test plan for sprint 1",
  "startDate": "2024-01-01",
  "endDate": "2024-01-15",
  "status": "active"
}
```

## Test Suites

### Get All Test Suites
**GET** `/testsuites`

### Create Test Suite
**POST** `/testsuites`

**Required Role:** Admin, Manager

Request:
```json
{
  "projectId": 1,
  "name": "Smoke Test Suite",
  "description": "Suite for smoke tests",
  "testCaseIds": [1, 2, 3]
}
```

### Add Test Case to Suite
**POST** `/testsuites/:id/testcases/:testCaseId`

**Required Role:** Admin, Manager

### Remove Test Case from Suite
**DELETE** `/testsuites/:id/testcases/:testCaseId`

**Required Role:** Admin, Manager

## Requirements

### Get All Requirements
**GET** `/requirements`

Query Parameters:
- `projectId`: Filter by project
- `type`: Filter by type
- `priority`: Filter by priority
- `status`: Filter by status

### Create Requirement
**POST** `/requirements`

**Required Role:** Admin, Manager

Request:
```json
{
  "projectId": 1,
  "title": "User Authentication",
  "description": "Implement user login",
  "type": "feature",
  "priority": "high",
  "status": "approved",
  "externalId": "JIRA-123"
}
```

### Get Traceability Matrix
**GET** `/requirements/traceability/:projectId`

Returns requirement-to-test case mapping with execution status.

## Reports

### Get Metrics
**GET** `/reports/metrics`

Query Parameters:
- `projectId`: Filter by project
- `startDate`: Start date for date range
- `endDate`: End date for date range

Response:
```json
{
  "success": true,
  "data": {
    "executionStats": {
      "totalExecutions": 100,
      "passed": 85,
      "failed": 10,
      "blocked": 3,
      "skipped": 2,
      "avgExecutionTime": 12.5
    },
    "testCaseStats": {
      "totalTestCases": 50,
      "automated": 30,
      "manual": 15,
      "toAutomate": 5
    },
    "passRate": "85.00",
    "priorityDistribution": [...],
    "typeDistribution": [...]
  }
}
```

### Get Execution Summary
**GET** `/reports/execution-summary`

### Get Test Coverage
**GET** `/reports/coverage?projectId=1`

### Get Trends
**GET** `/reports/trends?projectId=1&days=30`

### Export Report
**POST** `/reports/export`

Request:
```json
{
  "format": "pdf",
  "projectId": 1,
  "reportType": "metrics"
}
```

Formats: `pdf`, `excel`, `html`

## Users

### Get All Users
**GET** `/users`

**Required Role:** Admin

### Update User
**PUT** `/users/:id`

**Required Role:** Admin

Request:
```json
{
  "firstName": "John",
  "lastName": "Doe",
  "role": "manager",
  "isActive": true
}
```

### Delete User
**DELETE** `/users/:id`

**Required Role:** Admin

### Update Own Profile
**PUT** `/users/profile`

Request:
```json
{
  "firstName": "John",
  "lastName": "Doe"
}
```

## Error Responses

All error responses follow this format:

```json
{
  "success": false,
  "message": "Error message",
  "errors": [
    {
      "field": "email",
      "message": "Email is required"
    }
  ]
}
```

Common HTTP Status Codes:
- `200`: Success
- `201`: Created
- `400`: Bad Request
- `401`: Unauthorized
- `403`: Forbidden
- `404`: Not Found
- `409`: Conflict
- `500`: Internal Server Error

## Rate Limiting

API endpoints are rate limited to 100 requests per 15 minutes per IP address.

## WebSocket Support

Future versions will include WebSocket support for real-time updates.
