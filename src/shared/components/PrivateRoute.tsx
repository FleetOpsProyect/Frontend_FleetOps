import type { ReactNode } from 'react';
import { Navigate, useLocation } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import type { UserRole } from '../types/domain';
import { getHomeRouteForRole } from '../utils/roles';
import { AppLayout } from './AppLayout';

interface PrivateRouteProps {
  allowedRoles?: UserRole[];
  children: ReactNode;
}

export function PrivateRoute({ allowedRoles, children }: PrivateRouteProps) {
  const { isAuthenticated, session } = useAuth();
  const location = useLocation();

  if (!isAuthenticated || !session) {
    return <Navigate to="/login" state={{ from: location.pathname }} replace />;
  }

  if (allowedRoles && !allowedRoles.includes(session.role)) {
    return <Navigate to={getHomeRouteForRole(session.role)} replace />;
  }

  return <AppLayout>{children}</AppLayout>;
}
