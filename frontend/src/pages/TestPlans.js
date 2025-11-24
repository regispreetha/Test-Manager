import React, { useState, useEffect } from 'react';
import { testPlanAPI } from '../services/api';
import { toast } from 'react-toastify';

const TestPlans = () => {
  const [testPlans, setTestPlans] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchTestPlans();
  }, []);

  const fetchTestPlans = async () => {
    try {
      const response = await testPlanAPI.getAll();
      setTestPlans(response.data.data);
    } catch (error) {
      toast.error('Failed to load test plans');
    } finally {
      setLoading(false);
    }
  };

  if (loading) return <div className="loading">Loading...</div>;

  return (
    <div>
      <div className="flex-between mb-3">
        <h1>Test Plans</h1>
        <button className="btn btn-primary">Create Test Plan</button>
      </div>

      <div className="card">
        <table className="table">
          <thead>
            <tr>
              <th>Name</th>
              <th>Project</th>
              <th>Status</th>
              <th>Start Date</th>
              <th>End Date</th>
              <th>Created By</th>
            </tr>
          </thead>
          <tbody>
            {testPlans.map((plan) => (
              <tr key={plan.id}>
                <td>{plan.name}</td>
                <td>{plan.projectName}</td>
                <td>
                  <span className={`badge badge-${plan.status === 'active' ? 'success' : 'secondary'}`}>
                    {plan.status}
                  </span>
                </td>
                <td>{plan.startDate ? new Date(plan.startDate).toLocaleDateString() : 'N/A'}</td>
                <td>{plan.endDate ? new Date(plan.endDate).toLocaleDateString() : 'N/A'}</td>
                <td>{plan.createdByName}</td>
              </tr>
            ))}
          </tbody>
        </table>
        {testPlans.length === 0 && (
          <p className="text-center" style={{ padding: '20px' }}>No test plans found</p>
        )}
      </div>
    </div>
  );
};

export default TestPlans;
