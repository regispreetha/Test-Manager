import React, { useState, useEffect } from 'react';
import { testSuiteAPI } from '../services/api';
import { toast } from 'react-toastify';

const TestSuites = () => {
  const [testSuites, setTestSuites] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchTestSuites();
  }, []);

  const fetchTestSuites = async () => {
    try {
      const response = await testSuiteAPI.getAll();
      setTestSuites(response.data.data);
    } catch (error) {
      toast.error('Failed to load test suites');
    } finally {
      setLoading(false);
    }
  };

  if (loading) return <div className="loading">Loading...</div>;

  return (
    <div>
      <div className="flex-between mb-3">
        <h1>Test Suites</h1>
        <button className="btn btn-primary">Create Test Suite</button>
      </div>

      <div className="card">
        <table className="table">
          <thead>
            <tr>
              <th>Name</th>
              <th>Project</th>
              <th>Test Cases</th>
              <th>Created By</th>
              <th>Created At</th>
            </tr>
          </thead>
          <tbody>
            {testSuites.map((suite) => (
              <tr key={suite.id}>
                <td>{suite.name}</td>
                <td>{suite.projectName}</td>
                <td>{suite.testCaseCount || 0}</td>
                <td>{suite.createdByName}</td>
                <td>{new Date(suite.createdAt).toLocaleDateString()}</td>
              </tr>
            ))}
          </tbody>
        </table>
        {testSuites.length === 0 && (
          <p className="text-center" style={{ padding: '20px' }}>No test suites found</p>
        )}
      </div>
    </div>
  );
};

export default TestSuites;
