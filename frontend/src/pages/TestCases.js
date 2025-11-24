import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { testCaseAPI, projectAPI } from '../services/api';
import { toast } from 'react-toastify';

const TestCases = () => {
  const [testCases, setTestCases] = useState([]);
  const [projects, setProjects] = useState([]);
  const [loading, setLoading] = useState(true);
  const [filters, setFilters] = useState({ projectId: '', priority: '', type: '' });

  useEffect(() => {
    fetchData();
  }, [filters]);

  const fetchData = async () => {
    try {
      const [testCasesRes, projectsRes] = await Promise.all([
        testCaseAPI.getAll(filters),
        projectAPI.getAll(),
      ]);
      setTestCases(testCasesRes.data.data);
      setProjects(projectsRes.data.data);
    } catch (error) {
      toast.error('Failed to load test cases');
    } finally {
      setLoading(false);
    }
  };

  const getPriorityBadge = (priority) => {
    const badges = {
      critical: 'danger',
      high: 'warning',
      medium: 'info',
      low: 'secondary',
    };
    return badges[priority] || 'secondary';
  };

  if (loading) return <div className="loading">Loading...</div>;

  return (
    <div>
      <div className="flex-between mb-3">
        <h1>Test Cases</h1>
        <Link to="/testcases/new" className="btn btn-primary">Create Test Case</Link>
      </div>

      <div className="card mb-3">
        <div className="flex gap-2">
          <div className="form-group" style={{ marginBottom: 0, flex: 1 }}>
            <select
              className="form-control"
              value={filters.projectId}
              onChange={(e) => setFilters({ ...filters, projectId: e.target.value })}
            >
              <option value="">All Projects</option>
              {projects.map((p) => (
                <option key={p.id} value={p.id}>{p.name}</option>
              ))}
            </select>
          </div>
          <div className="form-group" style={{ marginBottom: 0, flex: 1 }}>
            <select
              className="form-control"
              value={filters.priority}
              onChange={(e) => setFilters({ ...filters, priority: e.target.value })}
            >
              <option value="">All Priorities</option>
              <option value="critical">Critical</option>
              <option value="high">High</option>
              <option value="medium">Medium</option>
              <option value="low">Low</option>
            </select>
          </div>
          <div className="form-group" style={{ marginBottom: 0, flex: 1 }}>
            <select
              className="form-control"
              value={filters.type}
              onChange={(e) => setFilters({ ...filters, type: e.target.value })}
            >
              <option value="">All Types</option>
              <option value="functional">Functional</option>
              <option value="integration">Integration</option>
              <option value="regression">Regression</option>
              <option value="smoke">Smoke</option>
            </select>
          </div>
        </div>
      </div>

      <div className="card">
        <table className="table">
          <thead>
            <tr>
              <th>ID</th>
              <th>Title</th>
              <th>Project</th>
              <th>Priority</th>
              <th>Type</th>
              <th>Status</th>
              <th>Actions</th>
            </tr>
          </thead>
          <tbody>
            {testCases.map((tc) => (
              <tr key={tc.id}>
                <td>{tc.id}</td>
                <td>
                  <Link to={`/testcases/${tc.id}`}>{tc.title}</Link>
                </td>
                <td>{tc.projectName}</td>
                <td>
                  <span className={`badge badge-${getPriorityBadge(tc.priority)}`}>
                    {tc.priority}
                  </span>
                </td>
                <td>{tc.type}</td>
                <td>
                  <span className={`badge badge-${tc.automationStatus === 'automated' ? 'success' : 'info'}`}>
                    {tc.automationStatus}
                  </span>
                </td>
                <td>
                  <Link to={`/testcases/${tc.id}`} className="btn btn-sm btn-secondary">
                    View
                  </Link>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
        {testCases.length === 0 && (
          <p className="text-center" style={{ padding: '20px' }}>No test cases found</p>
        )}
      </div>
    </div>
  );
};

export default TestCases;
