import React from 'react';
import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom';
import { AuthProvider, useAuth } from './context/AuthContext';
import Layout from './components/Layout';
import Login from './pages/Login';
import CreateTemplate from './pages/CreateTemplate';
import GenerateMemo from './pages/GenerateMemo';
import ManageTemplates from './pages/ManageTemplates';
import EditTemplate from './pages/EditTemplate';
import ManageMemos from './pages/ManageMemos';
import EditMemo from './pages/EditMemo';
import AddPersona from './pages/AddPersona';
import ManagePersonas from './pages/ManagePersonas';
import './App.css';

// Protected Route wrapper
function ProtectedRoute({ children }) {
  const { isAuthenticated, loading } = useAuth();

  if (loading) {
    return (
      <div style={{
        display: 'flex',
        justifyContent: 'center',
        alignItems: 'center',
        height: '100vh',
        fontSize: '18px',
        color: '#666',
      }}>
        Loading...
      </div>
    );
  }

  if (!isAuthenticated) {
    return <Navigate to="/login" replace />;
  }

  return children;
}

function AppRoutes() {
  const { isAuthenticated } = useAuth();

  return (
    <Routes>
      <Route 
        path="/login" 
        element={isAuthenticated ? <Navigate to="/manage-templates" replace /> : <Login />} 
      />
      <Route
        path="/"
        element={
          <ProtectedRoute>
            <Layout>
              <Navigate to="/manage-templates" replace />
            </Layout>
          </ProtectedRoute>
        }
      />
      <Route
        path="/create-template"
        element={
          <ProtectedRoute>
            <Layout>
              <CreateTemplate />
            </Layout>
          </ProtectedRoute>
        }
      />
      <Route
        path="/generate-memo"
        element={
          <ProtectedRoute>
            <Layout>
              <GenerateMemo />
            </Layout>
          </ProtectedRoute>
        }
      />
      <Route
        path="/manage-templates"
        element={
          <ProtectedRoute>
            <Layout>
              <ManageTemplates />
            </Layout>
          </ProtectedRoute>
        }
      />
      <Route
        path="/edit-template/:id"
        element={
          <ProtectedRoute>
            <Layout>
              <EditTemplate />
            </Layout>
          </ProtectedRoute>
        }
      />
      <Route
        path="/manage-memos"
        element={
          <ProtectedRoute>
            <Layout>
              <ManageMemos />
            </Layout>
          </ProtectedRoute>
        }
      />
      <Route
        path="/edit-memo/:id"
        element={
          <ProtectedRoute>
            <Layout>
              <EditMemo />
            </Layout>
          </ProtectedRoute>
        }
      />
      <Route
        path="/add-persona"
        element={
          <ProtectedRoute>
            <Layout>
              <AddPersona />
            </Layout>
          </ProtectedRoute>
        }
      />
      <Route
        path="/manage-personas"
        element={
          <ProtectedRoute>
            <Layout>
              <ManagePersonas />
            </Layout>
          </ProtectedRoute>
        }
      />
    </Routes>
  );
}

function App() {
  return (
    <Router>
      <AuthProvider>
        <AppRoutes />
      </AuthProvider>
    </Router>
  );
}

export default App;
