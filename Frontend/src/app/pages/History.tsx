import { useEffect, useState } from "react";
import { useLocation, useNavigate } from "react-router";
import { Filter, Search } from "lucide-react";

import { PrescriptionCard } from "../components/PrescriptionCard";
import { Input } from "../components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "../components/ui/select";
import { useAuth } from "../context/AuthContext";
import { api } from "../lib/api";

type PrescriptionSummary = Record<string, unknown>;

export function History() {
  const location = useLocation();
  const navigate = useNavigate();
  const { token } = useAuth();
  const isDoctor = location.pathname.startsWith("/doctor");

  const [prescriptions, setPrescriptions] = useState<PrescriptionSummary[]>([]);
  const [searchQuery, setSearchQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState<string>("all");

  useEffect(() => {
    if (!token) {
      return;
    }

    void api.prescriptions.mine(token).then(setPrescriptions).catch(console.error);
  }, [token]);

  const filteredPrescriptions = prescriptions.filter((prescription) => {
    const values = [
      String(prescription.prescriptionId || ""),
      String(prescription.patientName || ""),
      String(prescription.doctorName || ""),
    ]
      .join(" ")
      .toLowerCase();

    const matchesSearch = values.includes(searchQuery.toLowerCase());
    const matchesStatus = statusFilter === "all" || prescription.status === statusFilter;
    return matchesSearch && matchesStatus;
  });

  return (
    <div className="p-8">
      <div className="mb-8">
        <h1 className="mb-2">Historique</h1>
        <p className="text-muted-foreground">
          {isDoctor ? "Toutes vos ordonnances creees" : "Toutes les ordonnances verifiees"}
        </p>
      </div>

      <div className="mb-6 flex flex-col sm:flex-row gap-4">
        <div className="flex-1 relative">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 size-4 text-muted-foreground" />
          <Input
            placeholder="Rechercher par ID, patient ou medecin..."
            value={searchQuery}
            onChange={(event) => setSearchQuery(event.target.value)}
            className="pl-10"
          />
        </div>

        <Select value={statusFilter} onValueChange={setStatusFilter}>
          <SelectTrigger className="w-full sm:w-48">
            <Filter className="size-4 mr-2" />
            <SelectValue placeholder="Statut" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">Tous les statuts</SelectItem>
            <SelectItem value="active">Actif</SelectItem>
            <SelectItem value="used">Utilise</SelectItem>
            <SelectItem value="expired">Expire</SelectItem>
          </SelectContent>
        </Select>
      </div>

      <p className="text-sm text-muted-foreground mb-4">
        {filteredPrescriptions.length} ordonnance(s) trouvee(s)
      </p>

      {filteredPrescriptions.length > 0 ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {filteredPrescriptions.map((prescription) => {
            const prescriptionId = String(prescription.prescriptionId);
            return (
              <PrescriptionCard
                key={prescriptionId}
                id={prescriptionId}
                date={String(prescription.issuedAt || "")}
                patient={isDoctor ? String(prescription.patientName || "") : undefined}
                doctor={!isDoctor ? String(prescription.doctorName || "") : undefined}
                status={String(prescription.status || "active") as "active" | "used" | "expired"}
                onClick={() =>
                  navigate(
                    isDoctor
                      ? `/doctor/prescription/${prescriptionId}`
                      : `/pharmacist/verify?id=${prescriptionId}`,
                  )
                }
              />
            );
          })}
        </div>
      ) : (
        <div className="text-center py-12">
          <Search className="size-12 text-muted-foreground mx-auto mb-4" />
          <p className="text-muted-foreground">Aucune ordonnance trouvee</p>
        </div>
      )}
    </div>
  );
}
