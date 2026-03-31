import { Navigate, Outlet, useLocation } from "react-router";
import { AppSidebar } from "./AppSidebar";
import { useAuth } from "../context/AuthContext";

export function Layout() {
  const location = useLocation();
  const { loading, user } = useAuth();
  const role = location.pathname.startsWith("/doctor") 
    ? "doctor" 
    : location.pathname.startsWith("/patient") 
    ? "patient" 
    : "pharmacist";

  if (loading) {
    return <div className="min-h-screen flex items-center justify-center">Chargement...</div>;
  }

  if (!user || user.role !== role) {
    return <Navigate to={role === "patient" ? "/patient/login" : "/"} replace />;
  }

  return (
    <div className="flex h-screen">
      <AppSidebar role={role} />
      <main className="flex-1 overflow-auto">
        <Outlet />
      </main>
    </div>
  );
}
