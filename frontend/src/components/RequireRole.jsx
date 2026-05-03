import { Navigate } from 'react-router-dom';
import { useSelector } from 'react-redux';
import { roleNamesOf } from '../utils/userRoles';

export default function RequireRole({ roles: allowed, children }) {
  const user = useSelector((s) => s.auth.user);
  const names = roleNamesOf(user);
  if (!names.some((name) => allowed.includes(name))) return <Navigate to="/" replace />;
  return children;
}
