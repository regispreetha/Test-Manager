import React, { useState, useEffect } from 'react';
import { useParams } from 'react-router-dom';
import { projectAPI } from '../services/api';
import { toast } from 'react-toastify';

const ProjectDetail = () => {
  const { id } = useParams();
  const [project, setProject] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchProject();
  }, [id]);

  const fetchProject = async () => {
    try {
      const response = await projectAPI.getById(id);
      setProject(response.data.data);
    } catch (error) {
      toast.error('Failed to load project');
    } finally {
      setLoading(false);
    }
  };

  if (loading) return <div className="loading">Loading...</div>;
  if (!project) return <div className="error">Project not found</div>;

  return (
    <div>
      <h1>{project.name}</h1>

      <div className="card mb-3">
        <h3>Project Details</h3>
        <p><strong>Description:</strong> {project.description || 'N/A'}</p>
        <p><strong>Status:</strong> <span className={`badge badge-${project.status === 'active' ? 'success' : 'secondary'}`}>{project.status}</span></p>
        <p><strong>Created By:</strong> {project.createdByName}</p>
        <p><strong>Created At:</strong> {new Date(project.createdAt).toLocaleString()}</p>
      </div>

      <div className="grid grid-3">
        <div className="card">
          <h3>Test Cases</h3>
          <p style={{ fontSize: '32px', fontWeight: 'bold' }}>{project.testCaseCount || 0}</p>
        </div>
        <div className="card">
          <h3>Requirements</h3>
          <p style={{ fontSize: '32px', fontWeight: 'bold' }}>{project.requirementCount || 0}</p>
        </div>
      </div>
    </div>
  );
};

export default ProjectDetail;
