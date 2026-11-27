import React from 'react';
import { Navigate, useLocation } from 'react-router-dom';
import { isGranted } from '@/lib/abpUtility';
import { useAuthStore } from '@/stores/useAuthStore';

interface ProtectedRouteProps {
  permission?: string;
  children: React.ReactNode;
}

export const ProtectedRoute: React.FC<ProtectedRouteProps> = ({ permission, children }) => {
  const location = useLocation();
  const isAuthenticated = useAuthStore((s) => s.isAuthenticated());

  if (!isAuthenticated) {
    return <Navigate to="/user/login" state={{ from: location }} replace />;
  }

  if (permission && !isGranted(permission)) {
    return <Navigate to="/exception?type=401" replace />;
  }

  return <>{children}</>;
};

export default ProtectedRoute;
