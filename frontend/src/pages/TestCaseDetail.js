import React, { useState, useEffect } from 'react';
import { useParams } from 'react-router-dom';
import { testCaseAPI } from '../services/api';
import { toast } from 'react-toastify';

const TestCaseDetail = () => {
  const { id } = useParams();
  const [testCase, setTestCase] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (id !== 'new') {
      fetchTestCase();
    } else {
      setLoading(false);
    }
  }, [id]);

  const fetchTestCase = async () => {
    try {
      const response = await testCaseAPI.getById(id);
      setTestCase(response.data.data);
    } catch (error) {
      toast.error('Failed to load test case');
    } finally {
      setLoading(false);
    }
  };

  if (loading) return <div className="loading">Loading...</div>;
  if (id === 'new') return <div className="card"><p>Create Test Case form would go here</p></div>;
  if (!testCase) return <div className="error">Test case not found</div>;

  return (
    <div>
      <h1>{testCase.title}</h1>

      <div className="card">
        <h3>Test Case Details</h3>
        <p><strong>Project:</strong> {testCase.projectName}</p>
        <p><strong>Priority:</strong> <span className={`badge badge-warning`}>{testCase.priority}</span></p>
        <p><strong>Type:</strong> {testCase.type}</p>
        <p><strong>Severity:</strong> {testCase.severity}</p>
        <p><strong>Automation Status:</strong> <span className={`badge badge-info`}>{testCase.automationStatus}</span></p>

        <h4 className="mt-3">Description</h4>
        <p>{testCase.description || 'N/A'}</p>

        <h4 className="mt-3">Preconditions</h4>
        <p>{testCase.preconditions || 'N/A'}</p>

        <h4 className="mt-3">Test Steps</h4>
        <pre style={{ whiteSpace: 'pre-wrap', background: '#f5f5f5', padding: '10px', borderRadius: '4px' }}>
          {testCase.steps}
        </pre>

        <h4 className="mt-3">Expected Results</h4>
        <pre style={{ whiteSpace: 'pre-wrap', background: '#f5f5f5', padding: '10px', borderRadius: '4px' }}>
          {testCase.expectedResults}
        </pre>

        {testCase.executions && testCase.executions.length > 0 && (
          <>
            <h4 className="mt-3">Execution History</h4>
            <table className="table">
              <thead>
                <tr>
                  <th>Date</th>
                  <th>Status</th>
                  <th>Executed By</th>
                </tr>
              </thead>
              <tbody>
                {testCase.executions.map((exec) => (
                  <tr key={exec.id}>
                    <td>{new Date(exec.executedAt).toLocaleString()}</td>
                    <td>
                      <span className={`badge badge-${exec.status === 'passed' ? 'success' : 'danger'}`}>
                        {exec.status}
                      </span>
                    </td>
                    <td>{exec.executedByName}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </>
        )}
      </div>
    </div>
  );
};

export default TestCaseDetail;
