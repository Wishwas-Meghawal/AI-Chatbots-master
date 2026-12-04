import { Navigate, useLocation } from 'react-router-dom';
import { useAuth } from '../hooks/useAuth';
import { Loader2 } from 'lucide-react';

export default function ProtectedRoute({ children, adminOnly = false }) {
  const { user, loading } = useAuth();
  const location = useLocation();

  if (loading) {
    return (
      <div className="min-h-[70dvh] flex flex-col items-center justify-center space-y-4" role="status" aria-live="polite">
        <Loader2 className="w-8 h-8 text-[rgb(var(--accent))] animate-spin" aria-hidden="true" />
        <p className="text-sm text-[rgb(var(--muted-foreground))]">Verifying session...</p>
      </div>
    );
  }

  if (!user) {
    // Redirect unauthenticated users to /login preserving intended destination
    return <Navigate to="/login" state={{ from: location }} replace />;
  }

  if (adminOnly && user.role !== 'admin') {
    // Non-admin trying to access admin page redirected to home
    return <Navigate to="/" replace />;
  }

  return children;
}
