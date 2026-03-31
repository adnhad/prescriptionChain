import { useEffect, useState } from "react";
import { useNavigate } from "react-router";
import { CheckCircle, Search, XCircle } from "lucide-react";

import { PrescriptionCard } from "../../components/PrescriptionCard";
import { Button } from "../../components/ui/button";
import { Card } from "../../components/ui/card";
import { useAuth } from "../../context/AuthContext";
import { api } from "../../lib/api";

type PrescriptionSummary = Record<string, unknown>;

export function PharmacistDashboard() {
  const navigate = useNavigate();
  const { token, user } = useAuth();
  const [prescriptions, setPrescriptions] = useState<PrescriptionSummary[]>([]);

  useEffect(() => {
    if (!token) {
      return;
    }

    void api.prescriptions.mine(token).then(setPrescriptions).catch(console.error);
  }, [token]);

  const usedCount = prescriptions.filter((item) => item.status === "used").length;
  const activeCount = prescriptions.filter((item) => item.status === "active").length;
  const expiredCount = prescriptions.filter((item) => item.status === "expired").length;

  return (
    <div className="p-8">
      <div className="mb-8">
        <h1 className="mb-2">Tableau de bord</h1>
        <p className="text-muted-foreground">Bienvenue {user?.displayName || "Pharmacien"}</p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-8">
        <Card className="p-6">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm text-muted-foreground mb-1">Prescriptions verifiees</p>
              <h2>{prescriptions.length}</h2>
            </div>
            <div className="size-12 rounded-full bg-[#2A9D8F]/10 flex items-center justify-center">
              <Search className="size-6 text-[#2A9D8F]" />
            </div>
          </div>
        </Card>

        <Card className="p-6">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm text-muted-foreground mb-1">Delivrees</p>
              <h2>{usedCount}</h2>
            </div>
            <div className="size-12 rounded-full bg-[#2ECC71]/10 flex items-center justify-center">
              <CheckCircle className="size-6 text-[#2ECC71]" />
            </div>
          </div>
        </Card>

        <Card className="p-6">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm text-muted-foreground mb-1">Actives / expirees</p>
              <h2>{activeCount + expiredCount}</h2>
            </div>
            <div className="size-12 rounded-full bg-[#E74C3C]/10 flex items-center justify-center">
              <XCircle className="size-6 text-[#E74C3C]" />
            </div>
          </div>
        </Card>
      </div>

      <div className="mb-8">
        <Button
          onClick={() => navigate("/pharmacist/verify")}
          className="bg-[#2A9D8F] hover:bg-[#238276] text-white"
          size="lg"
        >
          <Search className="size-5 mr-2" />
          Verifier une ordonnance
        </Button>
      </div>

      <div>
        <h3 className="mb-4">Activite recente</h3>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {prescriptions.slice(0, 6).map((prescription) => (
            <PrescriptionCard
              key={String(prescription.prescriptionId)}
              id={String(prescription.prescriptionId)}
              date={String(prescription.usedAt || prescription.issuedAt || "")}
              doctor={String(prescription.doctorName || "")}
              status={String(prescription.status || "active") as "active" | "used" | "expired"}
              onClick={() => navigate(`/pharmacist/verify?id=${String(prescription.prescriptionId)}`)}
            />
          ))}
        </div>
      </div>
    </div>
  );
}
