import { useEffect, useMemo, useState } from "react";
import {
  AlertTriangle,
  CheckCircle,
  Clock,
  Search,
  UserPlus,
  XCircle,
} from "lucide-react";
import { toast } from "sonner";

import { Button } from "../../components/ui/button";
import { Card } from "../../components/ui/card";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "../../components/ui/dialog";
import { Input } from "../../components/ui/input";
import { Label } from "../../components/ui/label";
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
  const [showCreateDialog, setShowCreateDialog] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [createdCredentials, setCreatedCredentials] = useState<Record<string, string> | null>(null);
  const [form, setForm] = useState({
    role: "doctor",
    identityId: "",
    fullName: "",
    licenseNumber: "",
    email: "",
    phone: "",
    address: "",
    specialty: "",
  });

  const loadProfessionals = async () => {
    if (!token) {
      return;
    }

    const result = await api.professionals.list(token);
    setProfessionals(result);
  };

  useEffect(() => {
    if (!token) {
      return;
    }

    void loadProfessionals().catch(console.error);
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

  const updateForm = (field: string, value: string) => {
    setForm((current) => ({ ...current, [field]: value }));
  };

  const resetForm = () => {
    setForm({
      role: "doctor",
      identityId: "",
      fullName: "",
      licenseNumber: "",
      email: "",
      phone: "",
      address: "",
      specialty: "",
    });
  };

  const createProfessional = async () => {
    if (!token) {
      return;
    }

    try {
      setIsSubmitting(true);
      const payload = {
        role: form.role,
        identityId: form.identityId,
        fullName: form.fullName,
        licenseNumber: form.licenseNumber,
        profile: {
          email: form.email,
          phone: form.phone,
          address: form.address,
          specialty: form.role === "doctor" ? form.specialty : "",
        },
      };
      const result = await api.professionals.create(token, payload);
      setCreatedCredentials({
        identityId: String(result.credentials.identityId || ""),
        secret: String(result.credentials.secret || ""),
        role: String(result.credentials.role || ""),
      });
      await loadProfessionals();
      resetForm();
      toast.success("Professionnel cree et provisionne avec succes");
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Creation impossible");
    } finally {
      setIsSubmitting(false);
    }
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
          <div className="mb-4 flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
            <h2>Gestion des professionnels</h2>
            <Button
              onClick={() => {
                setCreatedCredentials(null);
                setShowCreateDialog(true);
              }}
              className="bg-[#264653] hover:bg-[#1f3943] text-white"
            >
              <UserPlus className="size-4 mr-2" />
              Ajouter un professionnel
            </Button>
          </div>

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

      <Dialog
        open={showCreateDialog}
        onOpenChange={(open) => {
          setShowCreateDialog(open);
          if (!open) {
            setCreatedCredentials(null);
            resetForm();
          }
        }}
      >
        <DialogContent className="sm:max-w-2xl">
          <DialogHeader>
            <DialogTitle>Ajouter un professionnel</DialogTitle>
            <DialogDescription>
              Creer le profil, provisionner l'identite Fabric et generer les identifiants
              de connexion.
            </DialogDescription>
          </DialogHeader>

          {createdCredentials ? (
            <div className="space-y-4">
              <Card className="border-[#2ECC71]/30 bg-[#2ECC71]/5 p-5">
                <h3 className="mb-3 text-[#2ECC71]">Professionnel cree avec succes</h3>
                <div className="space-y-2 text-sm">
                  <p>
                    Identite:{" "}
                    <span className="font-mono text-foreground">
                      {createdCredentials.identityId}
                    </span>
                  </p>
                  <p>
                    Secret initial:{" "}
                    <span className="font-mono text-foreground">
                      {createdCredentials.secret}
                    </span>
                  </p>
                  <p>
                    Role: <span className="text-foreground">{createdCredentials.role}</span>
                  </p>
                </div>
              </Card>
              <p className="text-sm text-muted-foreground">
                Conservez ce secret maintenant. Il ne sera pas reaffiche automatiquement.
              </p>
            </div>
          ) : (
            <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
              <div>
                <Label htmlFor="role">Role</Label>
                <select
                  id="role"
                  value={form.role}
                  onChange={(event) => updateForm("role", event.target.value)}
                  className="mt-2 flex h-10 w-full rounded-md border bg-background px-3 py-2 text-sm"
                >
                  <option value="doctor">Medecin</option>
                  <option value="pharmacist">Pharmacien</option>
                </select>
              </div>
              <div>
                <Label htmlFor="identityId">Identite Fabric</Label>
                <Input
                  id="identityId"
                  value={form.identityId}
                  onChange={(event) => updateForm("identityId", event.target.value)}
                  placeholder="doctor.saad"
                  className="mt-2"
                />
              </div>
              <div>
                <Label htmlFor="fullName">Nom complet</Label>
                <Input
                  id="fullName"
                  value={form.fullName}
                  onChange={(event) => updateForm("fullName", event.target.value)}
                  className="mt-2"
                />
              </div>
              <div>
                <Label htmlFor="licenseNumber">Licence</Label>
                <Input
                  id="licenseNumber"
                  value={form.licenseNumber}
                  onChange={(event) => updateForm("licenseNumber", event.target.value)}
                  className="mt-2"
                />
              </div>
              <div>
                <Label htmlFor="email">Email</Label>
                <Input
                  id="email"
                  value={form.email}
                  onChange={(event) => updateForm("email", event.target.value)}
                  className="mt-2"
                />
              </div>
              <div>
                <Label htmlFor="phone">Telephone</Label>
                <Input
                  id="phone"
                  value={form.phone}
                  onChange={(event) => updateForm("phone", event.target.value)}
                  className="mt-2"
                />
              </div>
              <div className="md:col-span-2">
                <Label htmlFor="address">Adresse</Label>
                <Input
                  id="address"
                  value={form.address}
                  onChange={(event) => updateForm("address", event.target.value)}
                  className="mt-2"
                />
              </div>
              {form.role === "doctor" && (
                <div className="md:col-span-2">
                  <Label htmlFor="specialty">Specialite</Label>
                  <Input
                    id="specialty"
                    value={form.specialty}
                    onChange={(event) => updateForm("specialty", event.target.value)}
                    className="mt-2"
                  />
                </div>
              )}
            </div>
          )}

          <DialogFooter>
            <Button
              variant="outline"
              onClick={() => setShowCreateDialog(false)}
              disabled={isSubmitting}
            >
              {createdCredentials ? "Fermer" : "Annuler"}
            </Button>
            {!createdCredentials && (
              <Button
                onClick={() => void createProfessional()}
                disabled={
                  isSubmitting ||
                  !form.identityId ||
                  !form.fullName ||
                  !form.licenseNumber ||
                  !form.email
                }
                className="bg-[#264653] hover:bg-[#1f3943] text-white"
              >
                {isSubmitting ? "Provisionnement..." : "Creer et provisionner"}
              </Button>
            )}
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
