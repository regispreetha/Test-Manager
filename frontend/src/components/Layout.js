import React, { useState } from 'react';
import { Outlet, Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import './Layout.css';

const Layout = () => {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const [sidebarOpen, setSidebarOpen] = useState(true);

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  return (
    <div className="layout">
      <header className="header">
        <div className="header-left">
          <button className="menu-toggle" onClick={() => setSidebarOpen(!sidebarOpen)}>
            ☰
          </button>
          <h1 className="app-title">Test Manager</h1>
        </div>
        <div className="header-right">
          <span className="user-name">
            {user?.firstName} {user?.lastName} ({user?.role})
          </span>
          <button onClick={handleLogout} className="btn btn-sm btn-secondary">
            Logout
          </button>
        </div>
      </header>

      <div className="main-content">
        <aside className={`sidebar ${sidebarOpen ? 'open' : 'closed'}`}>
          <nav className="nav">
            <Link to="/" className="nav-item">
              📊 Dashboard
            </Link>
            <Link to="/projects" className="nav-item">
              📁 Projects
            </Link>
            <Link to="/testcases" className="nav-item">
              📝 Test Cases
            </Link>
            <Link to="/executions" className="nav-item">
              ▶️ Executions
            </Link>
            <Link to="/testplans" className="nav-item">
              📋 Test Plans
            </Link>
            <Link to="/testsuites" className="nav-item">
              📦 Test Suites
            </Link>
            <Link to="/requirements" className="nav-item">
              📄 Requirements
            </Link>
            <Link to="/reports" className="nav-item">
              📈 Reports
            </Link>
            {user?.role === 'admin' && (
              <Link to="/users" className="nav-item">
                👥 Users
              </Link>
            )}
          </nav>
        </aside>

        <main className="content">
          <Outlet />
        </main>
      </div>
    </div>
  );
};

export default Layout;
