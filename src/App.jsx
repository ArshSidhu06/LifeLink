import React, { useEffect } from 'react';
import { Routes, Route, Navigate, useLocation } from 'react-router-dom';
import { useAuth } from './context/AuthContext';
import Navbar from './components/Navbar';
import { useData } from './context/DataContext';

import Home from './pages/Home';
import Login from './pages/Login';
import Search from './pages/Search';
import DonorDashboard from './pages/DonorDashboard';
import BankDashboard from './pages/BankDashboard';
import AdminDashboard from './pages/AdminDashboard';
import MyRequests from './pages/MyRequests';
import Camps from './pages/Camps';
import Notifications from './pages/Notifications';
import NotFound from './pages/NotFound';
import { LoadingSkeleton } from './components/DataState';

const getHomeForRole = (role) => ({
  donor: '/donor',
  bank: '/bank',
  admin: '/admin',
  seeker: '/my-requests'
}[role] || '/');

const ProtectedRoute = ({ roles, children }) => {
  const { user } = useAuth();
  if (!user) return <Navigate to="/login" replace />;
  if (roles && !roles.includes(user.role)) {
    return <Navigate to={getHomeForRole(user.role)} replace />;
  }
  return children;
};

function App() {
  const { user, loading, error: authError } = useAuth();
  const { error: dataError } = useData();
  const { pathname } = useLocation();

  useEffect(() => {
    const pageName = {
      '/': 'Find blood nearby',
      '/login': 'Sign in',
      '/search': 'Find blood',
      '/donor': 'Donor dashboard',
      '/bank': 'Blood bank dashboard',
      '/admin': 'Admin dashboard',
      '/my-requests': 'My requests',
      '/camps': 'Donation camps',
      '/notifications': 'Notifications'
    }[pathname] || 'Page not found';
    document.title = `${pageName} | LifeLink`;
  }, [pathname]);

  if (loading) {
    return <div className="mx-auto max-w-7xl px-4 py-10"><LoadingSkeleton label="Loading LifeLink" /></div>;
  }

  return (
    <div className="app-shell min-h-screen bg-gray-50 dark:bg-gray-950 text-gray-900 dark:text-gray-100">
      <Navbar />
      <main className="app-main container mx-auto w-full max-w-[1440px] px-4 py-6 sm:px-6 lg:py-10">
        {(authError || dataError) && (
          <div role="alert" className="mb-6 rounded-xl border border-red-300 bg-red-50 px-4 py-3 text-sm font-bold text-red-800 dark:border-red-900 dark:bg-red-950/40 dark:text-red-200">
            {authError || dataError}
          </div>
        )}
        <Routes>
          <Route path="/" element={<Home />} />
          <Route path="/login" element={user ? <Navigate to={getHomeForRole(user.role)} replace /> : <Login />} />
          <Route
            path="/search"
            element={user && user.role !== 'seeker' ? <Navigate to={getHomeForRole(user.role)} replace /> : <Search />}
          />
          
          <Route
            path="/donor" 
            element={<ProtectedRoute roles={['donor']}><DonorDashboard /></ProtectedRoute>}
          />
          <Route
            path="/bank" 
            element={<ProtectedRoute roles={['bank']}><BankDashboard /></ProtectedRoute>}
          />
          <Route
            path="/admin" 
            element={<ProtectedRoute roles={['admin']}><AdminDashboard /></ProtectedRoute>}
          />
          
          <Route path="/my-requests" element={<ProtectedRoute roles={['seeker']}><MyRequests /></ProtectedRoute>} />
          <Route path="/camps" element={<Camps />} />
          <Route path="/notifications" element={<ProtectedRoute><Notifications /></ProtectedRoute>} />
          
          <Route path="*" element={<NotFound />} />
        </Routes>
      </main>
    </div>
  );
}

export default App;
