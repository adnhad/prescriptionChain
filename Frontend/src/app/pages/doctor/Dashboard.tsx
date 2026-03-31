import { useEffect, useState } from "react";
import { useNavigate } from "react-router";
import { Clock, FileText, Plus, TrendingUp } from "lucide-react";

import { PrescriptionCard } from "../../components/PrescriptionCard";
import { Button } from "../../components/ui/button";
import { Card } from "../../components/ui/card";
import { useAuth } from "../../context/AuthContext";
import { api } from "../../lib/api";

type PrescriptionSummary = Record<string, unknown>;

export function DoctorDashboard() {
  const navigate = useNavigate();
  const { token, user } = useAuth();
  const [prescriptions, setPrescriptions] = useState<PrescriptionSummary[]>([]);

  useEffect(() => {
    if (!token) {
      return;
    }

    void api.prescriptions.mine(token).then(setPrescriptions).catch(console.error);
  }, [token]);

  const activeCount = prescriptions.filter((item) => item.status === "active").length;
  const usedCount = prescriptions.filter((item) => item.status === "used").length;

  return (
    <div className="p-8">
      <div className="mb-8">
        <h1 className="mb-2">Tableau de bord</h1>
        <p className="text-muted-foreground">Bienvenue {user?.displayName || "Docteur"}</p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-8">
        <Card className="p-6">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm text-muted-foreground mb-1">Ordonnances emises</p>
              <h2>{prescriptions.length}</h2>
            </div>
            <div className="size-12 rounded-full bg-[#2A9D8F]/10 flex items-center justify-center">
              <FileText className="size-6 text-[#2A9D8F]" />
            </div>
          </div>
        </Card>

        <Card className="p-6">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm text-muted-foreground mb-1">Actives</p>
              <h2>{activeCount}</h2>
            </div>
            <div className="size-12 rounded-full bg-[#2ECC71]/10 flex items-center justify-center">
              <TrendingUp className="size-6 text-[#2ECC71]" />
            </div>
          </div>
        </Card>

        <Card className="p-6">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm text-muted-foreground mb-1">Utilisees</p>
              <h2>{usedCount}</h2>
            </div>
            <div className="size-12 rounded-full bg-gray-100 flex items-center justify-center">
              <Clock className="size-6 text-gray-600" />
            </div>
          </div>
        </Card>
      </div>

      <div className="mb-8">
        <Button
          onClick={() => navigate("/doctor/new-prescription")}
          className="bg-[#2A9D8F] hover:bg-[#238276] text-white"
          size="lg"
        >
          <Plus className="size-5 mr-2" />
          Creer une nouvelle ordonnance
        </Button>
      </div>

      <div>
        <h3 className="mb-4">Ordonnances recentes</h3>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {prescriptions.slice(0, 6).map((prescription) => (
            <PrescriptionCard
              key={String(prescription.prescriptionId)}
              id={String(prescription.prescriptionId)}
              date={String(prescription.issuedAt || "")}
              patient={String(prescription.patientName || "")}
              status={String(prescription.status || "active") as "active" | "used" | "expired"}
              onClick={() => navigate(`/doctor/prescription/${String(prescription.prescriptionId)}`)}
            />
          ))}
        </div>
      </div>
    </div>
  );
}
