import { useEffect, useState } from "react";
import { Navigate, Outlet } from "react-router-dom";
import { getCurrentUser } from "../api/auth";

const ProtectedRoute = () => {
  const [isAuthenticated, setIsAuthenticated] = useState(null);

  useEffect(() => {
    const verifyUser = async () => {
      try {
        await getCurrentUser();
        setIsAuthenticated(true);
      } catch {
        setIsAuthenticated(false);
      }
    };

    verifyUser();
  }, []);

  // Authentication check in progress
  if (isAuthenticated === null) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-ink">
        <p className="text-sm font-medium text-white/50">
          Verifying authentication...
        </p>
      </div>
    );
  }

  // Redirect unauthenticated users
  if (!isAuthenticated) {
    return <Navigate to="/login" replace />;
  }

  // Allow authenticated users
  return <Outlet />;
};

export default ProtectedRoute;