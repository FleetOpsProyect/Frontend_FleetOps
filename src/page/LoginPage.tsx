import { Navigate } from 'react-router-dom';
import { LoginView } from '../features/ManageLogin/components/LoginView';
import { useAuth } from '../shared/context/AuthContext';
import { getHomeRouteForRole } from '../shared/utils/roles';

export function LoginPage() {
  const { isAuthenticated, session } = useAuth();

  if (isAuthenticated && session) {
    return <Navigate to={getHomeRouteForRole(session.role)} replace />;
  }

  return <LoginView />;
}
