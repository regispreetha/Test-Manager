import React, { useState, useEffect } from 'react';
import { reportAPI, projectAPI } from '../services/api';
import { toast } from 'react-toastify';

const Reports = () => {
  const [projects, setProjects] = useState([]);
  const [selectedProject, setSelectedProject] = useState('');
  const [coverage, setCoverage] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchProjects();
  }, []);

  useEffect(() => {
    if (selectedProject) {
      fetchCoverage();
    }
  }, [selectedProject]);

  const fetchProjects = async () => {
    try {
      const response = await projectAPI.getAll();
      setProjects(response.data.data);
      if (response.data.data.length > 0) {
        setSelectedProject(response.data.data[0].id);
      }
    } catch (error) {
      toast.error('Failed to load projects');
    } finally {
      setLoading(false);
    }
  };

  const fetchCoverage = async () => {
    try {
      const response = await reportAPI.getCoverage({ projectId: selectedProject });
      setCoverage(response.data.data);
    } catch (error) {
      toast.error('Failed to load coverage data');
    }
  };

  const handleExport = async (format) => {
    try {
      const response = await reportAPI.export({
        format,
        projectId: selectedProject,
        reportType: 'metrics',
      });

      const url = window.URL.createObjectURL(new Blob([response.data]));
      const link = document.createElement('a');
      link.href = url;
      link.setAttribute('download', `report.${format}`);
      document.body.appendChild(link);
      link.click();
      link.remove();

      toast.success(`Report exported as ${format.toUpperCase()}`);
    } catch (error) {
      toast.error('Failed to export report');
    }
  };

  if (loading) return <div className="loading">Loading...</div>;

  return (
    <div>
      <h1>Reports & Analytics</h1>

      <div className="card mb-3">
        <div className="flex gap-2">
          <div className="form-group" style={{ marginBottom: 0, flex: 1 }}>
            <label className="form-label">Select Project</label>
            <select
              className="form-control"
              value={selectedProject}
              onChange={(e) => setSelectedProject(e.target.value)}
            >
              {projects.map((p) => (
                <option key={p.id} value={p.id}>{p.name}</option>
              ))}
            </select>
          </div>
        </div>
      </div>

      {coverage && (
        <div className="grid grid-2 mb-3">
          <div className="card">
            <h3>Requirements Coverage</h3>
            <p style={{ fontSize: '24px', fontWeight: 'bold' }}>
              {coverage.requirementsCoverage.percentage}%
            </p>
            <p>
              {coverage.requirementsCoverage.covered} / {coverage.requirementsCoverage.total} requirements covered
            </p>
          </div>

          <div className="card">
            <h3>Test Execution Coverage</h3>
            <p style={{ fontSize: '24px', fontWeight: 'bold' }}>
              {coverage.executionCoverage.percentage}%
            </p>
            <p>
              {coverage.executionCoverage.executed} / {coverage.executionCoverage.total} test cases executed
            </p>
          </div>
        </div>
      )}

      <div className="card">
        <h3>Export Reports</h3>
        <div className="flex gap-2 mt-2">
          <button onClick={() => handleExport('pdf')} className="btn btn-secondary">
            Export as PDF
          </button>
          <button onClick={() => handleExport('excel')} className="btn btn-secondary">
            Export as Excel
          </button>
          <button onClick={() => handleExport('html')} className="btn btn-secondary">
            Export as HTML
          </button>
        </div>
      </div>
    </div>
  );
};

export default Reports;
