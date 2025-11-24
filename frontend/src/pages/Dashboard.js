import React, { useState, useEffect } from 'react';
import { reportAPI, projectAPI } from '../services/api';
import { toast } from 'react-toastify';
import { Line } from 'react-chartjs-2';
import {
  Chart as ChartJS,
  CategoryScale,
  LinearScale,
  PointElement,
  LineElement,
  Title,
  Tooltip,
  Legend,
} from 'chart.js';

ChartJS.register(CategoryScale, LinearScale, PointElement, LineElement, Title, Tooltip, Legend);

const Dashboard = () => {
  const [metrics, setMetrics] = useState(null);
  const [trends, setTrends] = useState([]);
  const [projects, setProjects] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchDashboardData();
  }, []);

  const fetchDashboardData = async () => {
    try {
      const [metricsRes, trendsRes, projectsRes] = await Promise.all([
        reportAPI.getMetrics(),
        reportAPI.getTrends({ days: 14 }),
        projectAPI.getAll({ status: 'active' }),
      ]);

      setMetrics(metricsRes.data.data);
      setTrends(trendsRes.data.data);
      setProjects(projectsRes.data.data);
    } catch (error) {
      toast.error('Failed to load dashboard data');
    } finally {
      setLoading(false);
    }
  };

  const chartData = {
    labels: trends.map((t) => t.date),
    datasets: [
      {
        label: 'Pass Rate %',
        data: trends.map((t) => t.passRate),
        borderColor: '#4CAF50',
        backgroundColor: 'rgba(76, 175, 80, 0.1)',
        tension: 0.4,
      },
    ],
  };

  const chartOptions = {
    responsive: true,
    plugins: {
      legend: { position: 'top' },
      title: { display: true, text: 'Test Pass Rate Trend (Last 14 Days)' },
    },
    scales: {
      y: { beginAtZero: true, max: 100 },
    },
  };

  if (loading) {
    return <div className="loading">Loading dashboard...</div>;
  }

  return (
    <div>
      <h1>Dashboard</h1>

      <div className="grid grid-4 mb-3">
        <div className="card">
          <h3>Total Executions</h3>
          <p style={{ fontSize: '32px', fontWeight: 'bold', color: '#667eea' }}>
            {metrics?.executionStats?.totalExecutions || 0}
          </p>
        </div>

        <div className="card">
          <h3>Pass Rate</h3>
          <p style={{ fontSize: '32px', fontWeight: 'bold', color: '#4CAF50' }}>
            {metrics?.passRate || 0}%
          </p>
        </div>

        <div className="card">
          <h3>Total Test Cases</h3>
          <p style={{ fontSize: '32px', fontWeight: 'bold', color: '#2196F3' }}>
            {metrics?.testCaseStats?.totalTestCases || 0}
          </p>
        </div>

        <div className="card">
          <h3>Active Projects</h3>
          <p style={{ fontSize: '32px', fontWeight: 'bold', color: '#FF9800' }}>
            {projects.length}
          </p>
        </div>
      </div>

      <div className="grid grid-2">
        <div className="card">
          <h3>Execution Status</h3>
          <div style={{ marginTop: '20px' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '10px' }}>
              <span>Passed:</span>
              <span className="badge badge-success">{metrics?.executionStats?.passed || 0}</span>
            </div>
            <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '10px' }}>
              <span>Failed:</span>
              <span className="badge badge-danger">{metrics?.executionStats?.failed || 0}</span>
            </div>
            <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '10px' }}>
              <span>Blocked:</span>
              <span className="badge badge-warning">{metrics?.executionStats?.blocked || 0}</span>
            </div>
            <div style={{ display: 'flex', justifyContent: 'space-between' }}>
              <span>Skipped:</span>
              <span className="badge badge-secondary">{metrics?.executionStats?.skipped || 0}</span>
            </div>
          </div>
        </div>

        <div className="card">
          <h3>Automation Status</h3>
          <div style={{ marginTop: '20px' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '10px' }}>
              <span>Automated:</span>
              <span className="badge badge-success">{metrics?.testCaseStats?.automated || 0}</span>
            </div>
            <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '10px' }}>
              <span>Manual:</span>
              <span className="badge badge-info">{metrics?.testCaseStats?.manual || 0}</span>
            </div>
            <div style={{ display: 'flex', justifyContent: 'space-between' }}>
              <span>To Automate:</span>
              <span className="badge badge-warning">{metrics?.testCaseStats?.toAutomate || 0}</span>
            </div>
          </div>
        </div>
      </div>

      {trends.length > 0 && (
        <div className="card mt-3">
          <Line data={chartData} options={chartOptions} />
        </div>
      )}
    </div>
  );
};

export default Dashboard;
