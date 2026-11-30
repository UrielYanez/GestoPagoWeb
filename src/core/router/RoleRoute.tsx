import { Navigate, Outlet } from 'react-router-dom';
import { useAuth } from '@/core/auth/AuthContext';
import type { RolUsuario } from '@/shared/types/api';

interface RoleRouteProps {
  allowedRoles: RolUsuario[];
}

export function RoleRoute({ allowedRoles }: RoleRouteProps) {
  const { session } = useAuth();

  if (!session) {
    return <Navigate to="/login" replace />;
  }

  if (!allowedRoles.includes(session.rol)) {
    const fallback = session.rol === 'ADMIN' ? '/admin' : '/dashboard';
    return <Navigate to={fallback} replace />;
  }

  return <Outlet />;
}
