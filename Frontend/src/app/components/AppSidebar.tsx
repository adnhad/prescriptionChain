import { Home, Plus, Search, Clock, User, Activity, FileText } from "lucide-react";
import { useLocation, Link } from "react-router";

interface AppSidebarProps {
  role: "doctor" | "pharmacist" | "patient";
}

export function AppSidebar({ role }: AppSidebarProps) {
  const location = useLocation();
  const basePath = `/${role}`;
  
  const doctorMenuItems = [
    { path: basePath, label: "Tableau de bord", icon: Home, exact: true },
    { path: `${basePath}/new-prescription`, label: "Nouvelle Ordonnance", icon: Plus },
    { path: `${basePath}/history`, label: "Historique", icon: Clock },
    { path: `${basePath}/profile`, label: "Mon Profil", icon: User },
  ];
  
  const pharmacistMenuItems = [
    { path: basePath, label: "Tableau de bord", icon: Home, exact: true },
    { path: `${basePath}/verify`, label: "Vérifier", icon: Search },
    { path: `${basePath}/history`, label: "Historique", icon: Clock },
    { path: `${basePath}/profile`, label: "Mon Profil", icon: User },
  ];

  const patientMenuItems = [
    { path: basePath, label: "Mon Espace Santé", icon: Home, exact: true },
    { path: `${basePath}/prescriptions`, label: "Mes Ordonnances", icon: FileText },
    { path: `${basePath}/profile`, label: "Mon Profil", icon: User },
  ];
  
  const menuItems = 
    role === "doctor" 
      ? doctorMenuItems 
      : role === "pharmacist" 
      ? pharmacistMenuItems 
      : patientMenuItems;
  
  const isActive = (path: string, exact?: boolean) => {
    if (exact) {
      return location.pathname === path;
    }
    return location.pathname.startsWith(path);
  };

  return (
    <div className="w-64 h-screen bg-[#264653] text-white flex flex-col">
      {/* Logo */}
      <div className="p-6 border-b border-[#1f3943]">
        <div className="flex items-center gap-2">
          <Activity className="size-8 text-[#2A9D8F]" />
          <h1 className="text-xl">PrescriptionChain</h1>
        </div>
        {role === "patient" && (
          <p className="text-xs text-white/60 mt-2">Espace Patient</p>
        )}
      </div>

      {/* Menu */}
      <nav className="flex-1 p-4">
        <ul className="space-y-2">
          {menuItems.map((item) => {
            const Icon = item.icon;
            const active = isActive(item.path, item.exact);
            
            return (
              <li key={item.path}>
                <Link
                  to={item.path}
                  className={`flex items-center gap-3 px-4 py-3 rounded-lg transition-colors ${
                    active
                      ? "bg-[#2A9D8F] text-white"
                      : "text-white/80 hover:bg-[#1f3943] hover:text-white"
                  }`}
                >
                  <Icon className="size-5" />
                  <span>{item.label}</span>
                </Link>
              </li>
            );
          })}
        </ul>
      </nav>

      {/* Footer */}
      <div className="p-4 border-t border-[#1f3943]">
        <div className="flex items-center gap-2 text-sm text-white/60">
          <div className="size-2 rounded-full bg-[#2ECC71] animate-pulse" />
          <span>Connecté au réseau Hyperledger</span>
        </div>
      </div>
    </div>
  );
}