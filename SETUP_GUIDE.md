# Test Manager - Setup Guide

## Quick Start

### Prerequisites
- Node.js v16 or higher
- npm or yarn
- Git

### Installation Steps

1. **Clone the repository**
   ```bash
   git clone <repository-url>
   cd Test-Manager
   ```

2. **Install dependencies**
   ```bash
   npm run install-all
   ```

3. **Configure backend environment**

   Create `backend/.env` file:
   ```env
   PORT=5000
   NODE_ENV=development
   JWT_SECRET=your-secret-key-here-change-in-production
   JWT_EXPIRE=24h
   DB_TYPE=sqlite
   DB_PATH=./database/testmanager.db
   CORS_ORIGIN=http://localhost:3000
   MAX_FILE_SIZE=10485760
   UPLOAD_PATH=./uploads
   RATE_LIMIT_WINDOW=15
   RATE_LIMIT_MAX=100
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
   cd backend
   npm run dev

   # Terminal 2 - Frontend
   cd frontend
   npm start
   ```

7. **Access the application**
   - Frontend: http://localhost:3000
   - Backend API: http://localhost:5000
   - Health check: http://localhost:5000/health

### Default Credentials

After running the seed command:
- **Admin**: admin@example.com / admin123
- **Manager**: manager@example.com / manager123
- **Tester**: tester@example.com / tester123

## Production Deployment

### Using PostgreSQL

1. Install PostgreSQL

2. Create database:
   ```sql
   CREATE DATABASE testmanager;
   ```

3. Update `backend/.env`:
   ```env
   DB_TYPE=postgres
   DB_HOST=localhost
   DB_PORT=5432
   DB_NAME=testmanager
   DB_USER=postgres
   DB_PASSWORD=your-password
   ```

4. Run migrations:
   ```bash
   npm run migrate
   ```

### Building for Production

1. **Build frontend**
   ```bash
   cd frontend
   npm run build
   ```

2. **Set production environment variables**
   ```env
   NODE_ENV=production
   JWT_SECRET=<strong-secret-key>
   DB_TYPE=postgres
   # ... other production configs
   ```

3. **Start backend**
   ```bash
   cd backend
   npm start
   ```

4. **Serve frontend** using nginx or serve the build directory

### Docker Deployment

Create `Dockerfile`:
```dockerfile
FROM node:16

WORKDIR /app

COPY package*.json ./
COPY backend/package*.json ./backend/
COPY frontend/package*.json ./frontend/

RUN npm run install-all

COPY . .

RUN cd frontend && npm run build

EXPOSE 5000

CMD ["npm", "start"]
```

Build and run:
```bash
docker build -t test-manager .
docker run -p 5000:5000 -e JWT_SECRET=your-secret test-manager
```

### Using Docker Compose

Create `docker-compose.yml`:
```yaml
version: '3.8'

services:
  postgres:
    image: postgres:14
    environment:
      POSTGRES_DB: testmanager
      POSTGRES_USER: postgres
      POSTGRES_PASSWORD: password
    volumes:
      - postgres_data:/var/lib/postgresql/data
    ports:
      - "5432:5432"

  app:
    build: .
    ports:
      - "5000:5000"
    environment:
      - NODE_ENV=production
      - DB_TYPE=postgres
      - DB_HOST=postgres
      - DB_NAME=testmanager
      - DB_USER=postgres
      - DB_PASSWORD=password
      - JWT_SECRET=your-secret-key
    depends_on:
      - postgres

volumes:
  postgres_data:
```

Run:
```bash
docker-compose up -d
```

## Environment Variables

### Backend Required Variables
- `PORT`: Server port (default: 5000)
- `NODE_ENV`: Environment (development/production)
- `JWT_SECRET`: Secret key for JWT tokens
- `JWT_EXPIRE`: Token expiration time
- `DB_TYPE`: Database type (sqlite/postgres)

### Backend Optional Variables
- `DB_PATH`: SQLite database path
- `DB_HOST`, `DB_PORT`, `DB_NAME`, `DB_USER`, `DB_PASSWORD`: PostgreSQL settings
- `CORS_ORIGIN`: Allowed CORS origin
- `MAX_FILE_SIZE`: Maximum upload file size in bytes
- `UPLOAD_PATH`: Path for uploaded files
- `RATE_LIMIT_WINDOW`: Rate limit window in minutes
- `RATE_LIMIT_MAX`: Maximum requests per window

## Database Migrations

### Running Migrations
```bash
npm run migrate
```

### Creating New Migration

1. Create file in `backend/migrations/` with format: `00X_migration_name.js`

2. Structure:
```javascript
const { run } = require('../config/database');

const up = async () => {
  // Migration code
  await run(`CREATE TABLE ...`);
};

const down = async () => {
  // Rollback code
  await run(`DROP TABLE ...`);
};

module.exports = { up, down };
```

3. Add to `backend/migrations/runMigrations.js`

## Testing

### Running Tests
```bash
# Backend tests
cd backend
npm test

# With coverage
npm test -- --coverage
```

### Writing Tests

Create test files in `backend/tests/`:
```javascript
const request = require('supertest');
const app = require('../server');

describe('Feature Tests', () => {
  it('should do something', async () => {
    const response = await request(app).get('/api/endpoint');
    expect(response.status).toBe(200);
  });
});
```

## Backup and Restore

### SQLite Backup
```bash
# Backup
cp backend/database/testmanager.db backup/testmanager_$(date +%Y%m%d).db

# Restore
cp backup/testmanager_YYYYMMDD.db backend/database/testmanager.db
```

### PostgreSQL Backup
```bash
# Backup
pg_dump -U postgres testmanager > backup/testmanager_$(date +%Y%m%d).sql

# Restore
psql -U postgres testmanager < backup/testmanager_YYYYMMDD.sql
```

## Troubleshooting

### Common Issues

**Port already in use**
```bash
# Kill process on port 5000
lsof -ti:5000 | xargs kill -9
```

**Database connection error**
- Check database configuration in `.env`
- Ensure database service is running
- Verify database permissions

**Migration errors**
- Check database connection
- Ensure previous migrations ran successfully
- Check migration file syntax

**CORS errors**
- Verify `CORS_ORIGIN` in backend `.env`
- Check frontend proxy configuration

**File upload errors**
- Check `MAX_FILE_SIZE` setting
- Verify `uploads` directory permissions
- Check disk space

## Monitoring and Logs

### Log Files
- Location: `backend/logs/`
- `combined.log`: All logs
- `error.log`: Error logs only

### Log Rotation
Logs automatically rotate at 5MB, keeping 5 files.

### Monitoring Endpoints
- Health: `GET /health`
- Returns server status and timestamp

## Performance Optimization

### Database Indexing
Add indexes for frequently queried fields:
```sql
CREATE INDEX idx_testcases_project ON testCases(projectId);
CREATE INDEX idx_executions_testcase ON testExecutions(testCaseId);
```

### Caching
Consider implementing Redis for:
- Session storage
- API response caching
- Rate limiting

### CDN
Use CDN for serving static frontend files in production.

## Security Best Practices

1. **Change default JWT secret**
2. **Use strong passwords**
3. **Enable HTTPS in production**
4. **Regular security updates**
5. **Database backups**
6. **Rate limiting** (already implemented)
7. **Input validation** (already implemented)
8. **SQL injection prevention** (parameterized queries used)

## Support

For issues and questions:
- Create an issue in the repository
- Check existing documentation
- Review API documentation

## License

MIT License - See LICENSE file for details
