import { Navigate, Outlet } from 'react-router';
import { useAuth } from '../hooks/useAuth';
import { USER_ROLES } from '../constants/roles';
import { ROUTES } from '../constants/routes';

export default function RoleRoute({ allowedRoles = [] }) {
  const { user } = useAuth();

  if (!user) {
    return <Navigate to={ROUTES.LOGIN} replace />;
  }

  if (!allowedRoles.includes(user.role)) {
    const fallback =
      user.role === USER_ROLES.ADMIN ? ROUTES.ADMIN_DASHBOARD : ROUTES.DASHBOARD;
    return <Navigate to={fallback} replace />;
  }

  return <Outlet />;
}
