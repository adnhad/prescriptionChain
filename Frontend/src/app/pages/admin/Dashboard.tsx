import { useEffect, useMemo, useState } from "react";
import {
  AlertTriangle,
  CheckCircle,
  Clock,
  Search,
  UserPlus,
  XCircle,
} from "lucide-react";

import { Button } from "../../components/ui/button";
import { Card } from "../../components/ui/card";
import { Input } from "../../components/ui/input";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "../../components/ui/table";
import { useAuth } from "../../context/AuthContext";
import { api } from "../../lib/api";

type Professional = Record<string, unknown>;
type FilterType = "all" | "doctor" | "pharmacist" | "pending";

export function AdminDashboard() {
  const { token } = useAuth();
  const [professionals, setProfessionals] = useState<Professional[]>([]);
  const [filter, setFilter] = useState<FilterType>("all");
  const [searchQuery, setSearchQuery] = useState("");

  useEffect(() => {
    if (!token) {
      return;
    }

    void api.professionals.list(token).then(setProfessionals).catch(console.error);
  }, [token]);

  const filteredProfessionals = useMemo(
    () =>
      professionals.filter((professional) => {
        const matchesFilter =
          filter === "all"
            ? true
            : filter === "pending"
            ? professional.status === "pending"
            : professional.role === filter;

        const matchesSearch = [
          String(professional.fullName || ""),
          String(professional.email || ""),
          String(professional.licenseNumber || ""),
        ]
          .join(" ")
          .toLowerCase()
          .includes(searchQuery.toLowerCase());

        return matchesFilter && matchesSearch;
      }),
    [filter, professionals, searchQuery],
  );

  const stats = {
    total: professionals.length,
    active: professionals.filter((item) => item.status === "active").length,
    pending: professionals.filter((item) => item.status === "pending").length,
    suspended: professionals.filter((item) => item.status === "suspended").length,
  };

  const updateStatus = async (professionalId: string, status: string, details: string) => {
    if (!token) {
      return;
    }

    const updated = await api.professionals.updateStatus(token, professionalId, status, details);
    setProfessionals((current) =>
      current.map((item) =>
        item.professionalId === professionalId ? { ...item, ...updated } : item,
      ),
    );
  };

  const getStatusBadge = (status: string) => {
    switch (status) {
      case "active":
        return (
          <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs bg-[#2ECC71]/10 text-[#2ECC71]">
            <CheckCircle className="size-3" />
            Actif
          </span>
        );
      case "pending":
        return (
          <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs bg-[#F39C12]/10 text-[#F39C12]">
            <Clock className="size-3" />
            En attente
          </span>
        );
      default:
        return (
          <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs bg-[#E74C3C]/10 text-[#E74C3C]">
            <XCircle className="size-3" />
            Suspendu
          </span>
        );
    }
  };

  return (
    <div className="p-8 max-w-7xl mx-auto">
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4 mb-8">
        <Card className="p-4 border-l-4 border-l-[#2A9D8F]">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-xs text-muted-foreground mb-1">Total</p>
              <h3 className="text-[#2A9D8F]">{stats.total}</h3>
            </div>
            <UserPlus className="size-8 text-[#2A9D8F]/30" />
          </div>
        </Card>

        <Card className="p-4 border-l-4 border-l-[#2ECC71]">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-xs text-muted-foreground mb-1">Actifs</p>
              <h3 className="text-[#2ECC71]">{stats.active}</h3>
            </div>
            <CheckCircle className="size-8 text-[#2ECC71]/30" />
          </div>
        </Card>

        <Card className="p-4 border-l-4 border-l-[#F39C12]">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-xs text-muted-foreground mb-1">En attente</p>
              <h3 className="text-[#F39C12]">{stats.pending}</h3>
            </div>
            <Clock className="size-8 text-[#F39C12]/30" />
          </div>
        </Card>

        <Card className="p-4 border-l-4 border-l-[#E74C3C]">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-xs text-muted-foreground mb-1">Suspendus</p>
              <h3 className="text-[#E74C3C]">{stats.suspended}</h3>
            </div>
            <AlertTriangle className="size-8 text-[#E74C3C]/30" />
          </div>
        </Card>
      </div>

      <Card className="p-6">
        <div className="mb-6">
          <h2 className="mb-4">Gestion des professionnels</h2>

          <div className="mb-4">
            <div className="relative max-w-md">
              <Search className="size-4 text-muted-foreground absolute left-3 top-1/2 -translate-y-1/2" />
              <Input
                type="text"
                placeholder="Rechercher par nom, email ou licence..."
                value={searchQuery}
                onChange={(event) => setSearchQuery(event.target.value)}
                className="pl-10"
              />
            </div>
          </div>

          <div className="flex gap-2 flex-wrap">
            {(["all", "doctor", "pharmacist", "pending"] as const).map((value) => (
              <Button
                key={value}
                variant={filter === value ? "default" : "outline"}
                onClick={() => setFilter(value)}
                className={filter === value ? "bg-[#264653] hover:bg-[#1f3943]" : ""}
              >
                {value === "all"
                  ? "Tous"
                  : value === "doctor"
                  ? "Medecins"
                  : value === "pharmacist"
                  ? "Pharmaciens"
                  : `En attente (${stats.pending})`}
              </Button>
            ))}
          </div>
        </div>

        <div className="border rounded-lg overflow-hidden">
          <Table>
            <TableHeader>
              <TableRow className="bg-gray-50">
                <TableHead>Nom</TableHead>
                <TableHead>Role</TableHead>
                <TableHead>Licence</TableHead>
                <TableHead>Email</TableHead>
                <TableHead>Statut</TableHead>
                <TableHead className="text-right">Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {filteredProfessionals.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={6} className="text-center py-8 text-muted-foreground">
                    Aucun professionnel trouve
                  </TableCell>
                </TableRow>
              ) : (
                filteredProfessionals.map((professional) => (
                  <TableRow
                    key={String(professional.professionalId)}
                    className="hover:bg-gray-50"
                  >
                    <TableCell className="font-medium">{String(professional.fullName || "")}</TableCell>
                    <TableCell>{String(professional.role || "")}</TableCell>
                    <TableCell>
                      <span className="font-mono text-sm">
                        {String(professional.licenseNumber || "")}
                      </span>
                    </TableCell>
                    <TableCell className="text-sm text-muted-foreground">
                      {String(professional.email || "")}
                    </TableCell>
                    <TableCell>{getStatusBadge(String(professional.status || ""))}</TableCell>
                    <TableCell className="text-right">
                      <div className="flex justify-end gap-2">
                        {professional.status === "pending" && (
                          <Button
                            size="sm"
                            onClick={() =>
                              void updateStatus(
                                String(professional.professionalId),
                                "active",
                                "Activation admin",
                              )
                            }
                            className="bg-[#2ECC71] hover:bg-[#27ae60] text-white"
                          >
                            <CheckCircle className="size-3 mr-1" />
                            Approuver
                          </Button>
                        )}
                        {professional.status === "active" && (
                          <Button
                            size="sm"
                            variant="destructive"
                            onClick={() =>
                              void updateStatus(
                                String(professional.professionalId),
                                "suspended",
                                "Suspension admin",
                              )
                            }
                          >
                            <XCircle className="size-3 mr-1" />
                            Suspendre
                          </Button>
                        )}
                        {professional.status === "suspended" && (
                          <Button
                            size="sm"
                            onClick={() =>
                              void updateStatus(
                                String(professional.professionalId),
                                "active",
                                "Reactivation admin",
                              )
                            }
                            className="bg-[#2A9D8F] hover:bg-[#238276] text-white"
                          >
                            <CheckCircle className="size-3 mr-1" />
                            Reactiver
                          </Button>
                        )}
                      </div>
                    </TableCell>
                  </TableRow>
                ))
              )}
            </TableBody>
          </Table>
        </div>
      </Card>
    </div>
  );
}
