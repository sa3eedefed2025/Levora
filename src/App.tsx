import React, { useEffect } from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { AuthProvider, useAuth } from './contexts/AuthContext';
import LoginPage from './pages/auth/Login';
import AdminLoginPage from './pages/super-admin/Login';
import SuperAdminDashboard from './pages/super-admin/Dashboard';
import SetupAdmin from './pages/super-admin/SetupAdmin';
import RestoDashboard from './pages/restaurant/Dashboard';
import PublicMenu from './pages/public/Menu';
import LandingPage from './pages/public/Landing';
import './lib/i18n';

const ProtectedRoute = ({ children, role }: { children: React.ReactNode, role?: string }) => {
  const { profile, loading, isAdmin, isOwner } = useAuth();
  
  if (loading) return <div className="flex items-center justify-center h-screen">Loading...</div>;
  if (!profile) {
    if (role === 'admin') return <Navigate to="/management-login" />;
    return <Navigate to="/login" />;
  }
  
  if (role === 'admin' && !isAdmin) return <Navigate to="/" />;
  if (role === 'owner' && !isOwner) return <Navigate to="/" />;

  return <>{children}</>;
};

import { ErrorBoundary } from './components/ErrorBoundary';

function AppContent() {
  useEffect(() => {
    document.dir = 'rtl';
    document.documentElement.lang = 'ar';
    
    // Ensure the interface starts in the requested white/light mode by default
    const savedTheme = localStorage.getItem('system-theme');
    if (!savedTheme || savedTheme === 'dark') {
      localStorage.setItem('system-theme', 'light');
      document.documentElement.classList.remove('dark');
    }
  }, []);

  return (
    <ErrorBoundary>
      <Routes>
        <Route path="/login" element={<LoginPage />} />
        <Route path="/management-login" element={<AdminLoginPage />} />
        <Route path="/menu/:slug" element={<PublicMenu />} />
        
        <Route path="/setup-admin" element={<SetupAdmin />} />
        <Route path="/admin/dashboard/*" element={
          <ProtectedRoute role="admin">
            <SuperAdminDashboard />
          </ProtectedRoute>
        } />
        
        <Route path="/dashboard/*" element={
          <ProtectedRoute role="owner">
            <RestoDashboard />
          </ProtectedRoute>
        } />

        <Route path="/" element={<LandingPage />} />
      </Routes>
    </ErrorBoundary>
  );
}

export default function App() {
  return (
    <AuthProvider>
      <BrowserRouter>
        <AppContent />
      </BrowserRouter>
    </AuthProvider>
  );
}
