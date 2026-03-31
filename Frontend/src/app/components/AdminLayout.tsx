import { Activity, FileText, LogOut, Shield, Users } from "lucide-react";
import { Navigate, Outlet, useLocation, useNavigate } from "react-router";

import { useAuth } from "../context/AuthContext";
import { Button } from "./ui/button";

export function AdminLayout() {
  const navigate = useNavigate();
  const location = useLocation();
  const { loading, logout, user } = useAuth();

  const isActive = (path: string) => location.pathname === path;

  if (loading) {
    return <div className="min-h-screen flex items-center justify-center">Chargement...</div>;
  }

  if (!user || user.role !== "admin") {
    return <Navigate to="/admin/login" replace />;
  }

  const handleLogout = () => {
    logout();
    navigate("/admin/login");
  };

  return (
    <div className="min-h-screen bg-background">
      <header className="bg-white border-b border-gray-200 sticky top-0 z-50 shadow-sm">
        <div className="max-w-7xl mx-auto px-8 py-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-4">
              <div className="flex items-center gap-2">
                <Shield className="size-8 text-[#264653]" />
                <div>
                  <h1 className="text-lg">Administration</h1>
                  <p className="text-xs text-muted-foreground">Gestion des identites</p>
                </div>
              </div>

              <nav className="ml-8 flex items-center gap-2">
                <Button
                  variant={isActive("/admin") ? "default" : "ghost"}
                  onClick={() => navigate("/admin")}
                  className={isActive("/admin") ? "bg-[#264653] hover:bg-[#1f3943]" : ""}
                >
                  <Users className="size-4 mr-2" />
                  Professionnels
                </Button>
                <Button
                  variant={isActive("/admin/audit-logs") ? "default" : "ghost"}
                  onClick={() => navigate("/admin/audit-logs")}
                  className={
                    isActive("/admin/audit-logs") ? "bg-[#264653] hover:bg-[#1f3943]" : ""
                  }
                >
                  <FileText className="size-4 mr-2" />
                  Logs d'audit
                </Button>
              </nav>
            </div>

            <div className="flex items-center gap-4">
              <div className="flex items-center gap-2 px-3 py-2 bg-gray-50 rounded-lg">
                <div className="size-2 rounded-full bg-[#2ECC71] animate-pulse" />
                <span className="text-xs text-muted-foreground">Reseau Hyperledger actif</span>
              </div>

              <div className="border-l border-gray-200 pl-4">
                <div className="text-right mb-1">
                  <p className="text-sm font-medium">{user.displayName || "Administrateur"}</p>
                  <p className="text-xs text-muted-foreground">
                    {user.licenseNumber || "Compte admin"}
                  </p>
                </div>
              </div>

              <Button
                variant="outline"
                onClick={handleLogout}
                className="border-[#E74C3C] text-[#E74C3C] hover:bg-[#E74C3C] hover:text-white"
              >
                <LogOut className="size-4 mr-2" />
                Deconnexion
              </Button>
            </div>
          </div>
        </div>
      </header>

      <main>
        <Outlet />
      </main>

      <footer className="border-t border-gray-200 bg-white mt-12">
        <div className="max-w-7xl mx-auto px-8 py-6">
          <div className="flex items-center justify-between text-sm text-muted-foreground">
            <div className="flex items-center gap-2">
              <Activity className="size-4 text-[#2A9D8F]" />
              <span>PrescriptionChain v1.0</span>
            </div>
            <div>© 2026 - Systeme de gestion blockchain des ordonnances medicales</div>
          </div>
        </div>
      </footer>
    </div>
  );
}
