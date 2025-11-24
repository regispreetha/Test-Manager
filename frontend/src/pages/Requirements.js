import React, { useState, useEffect } from 'react';
import { requirementAPI } from '../services/api';
import { toast } from 'react-toastify';

const Requirements = () => {
  const [requirements, setRequirements] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchRequirements();
  }, []);

  const fetchRequirements = async () => {
    try {
      const response = await requirementAPI.getAll();
      setRequirements(response.data.data);
    } catch (error) {
      toast.error('Failed to load requirements');
    } finally {
      setLoading(false);
    }
  };

  if (loading) return <div className="loading">Loading...</div>;

  return (
    <div>
      <div className="flex-between mb-3">
        <h1>Requirements</h1>
        <button className="btn btn-primary">Create Requirement</button>
      </div>

      <div className="card">
        <table className="table">
          <thead>
            <tr>
              <th>ID</th>
              <th>Title</th>
              <th>Project</th>
              <th>Type</th>
              <th>Priority</th>
              <th>Status</th>
              <th>External ID</th>
            </tr>
          </thead>
          <tbody>
            {requirements.map((req) => (
              <tr key={req.id}>
                <td>{req.id}</td>
                <td>{req.title}</td>
                <td>{req.projectName}</td>
                <td>{req.type}</td>
                <td>
                  <span className={`badge badge-${req.priority === 'high' ? 'warning' : 'info'}`}>
                    {req.priority}
                  </span>
                </td>
                <td>
                  <span className={`badge badge-${req.status === 'approved' ? 'success' : 'secondary'}`}>
                    {req.status}
                  </span>
                </td>
                <td>{req.externalId || 'N/A'}</td>
              </tr>
            ))}
          </tbody>
        </table>
        {requirements.length === 0 && (
          <p className="text-center" style={{ padding: '20px' }}>No requirements found</p>
        )}
      </div>
    </div>
  );
};

export default Requirements;
