import React, { useState, useEffect } from 'react';
import { executionAPI } from '../services/api';
import { toast } from 'react-toastify';

const TestExecutions = () => {
  const [executions, setExecutions] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchExecutions();
  }, []);

  const fetchExecutions = async () => {
    try {
      const response = await executionAPI.getAll();
      setExecutions(response.data.data);
    } catch (error) {
      toast.error('Failed to load executions');
    } finally {
      setLoading(false);
    }
  };

  const getStatusBadge = (status) => {
    const badges = {
      passed: 'success',
      failed: 'danger',
      blocked: 'warning',
      skipped: 'secondary',
      in_progress: 'info',
    };
    return badges[status] || 'secondary';
  };

  if (loading) return <div className="loading">Loading...</div>;

  return (
    <div>
      <h1>Test Executions</h1>

      <div className="card">
        <table className="table">
          <thead>
            <tr>
              <th>ID</th>
              <th>Test Case</th>
              <th>Status</th>
              <th>Executed By</th>
              <th>Executed At</th>
              <th>Duration (min)</th>
            </tr>
          </thead>
          <tbody>
            {executions.map((exec) => (
              <tr key={exec.id}>
                <td>{exec.id}</td>
                <td>{exec.testCaseTitle}</td>
                <td>
                  <span className={`badge badge-${getStatusBadge(exec.status)}`}>
                    {exec.status}
                  </span>
                </td>
                <td>{exec.executedByName}</td>
                <td>{new Date(exec.executedAt).toLocaleString()}</td>
                <td>{exec.executionTime || 'N/A'}</td>
              </tr>
            ))}
          </tbody>
        </table>
        {executions.length === 0 && (
          <p className="text-center" style={{ padding: '20px' }}>No executions found</p>
        )}
      </div>
    </div>
  );
};

export default TestExecutions;
