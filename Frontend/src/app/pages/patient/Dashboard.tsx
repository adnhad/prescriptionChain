import { useEffect, useState } from "react";
import { useNavigate } from "react-router";
import { AlertCircle, CheckCircle, FileText, Lock } from "lucide-react";

import { StatusBadge } from "../../components/StatusBadge";
import { Card } from "../../components/ui/card";
import { Button } from "../../components/ui/button";
import { useAuth } from "../../context/AuthContext";
import { api } from "../../lib/api";

type PrescriptionSummary = Record<string, unknown>;

export function PatientDashboard() {
  const navigate = useNavigate();
  const { token, user } = useAuth();
  const [prescriptions, setPrescriptions] = useState<PrescriptionSummary[]>([]);

  useEffect(() => {
    if (!token) {
      return;
    }

    void api.prescriptions.mine(token).then(setPrescriptions).catch(console.error);
  }, [token]);

  const activePrescriptions = prescriptions.filter((item) => item.status === "active").length;
  const usedPrescriptions = prescriptions.filter((item) => item.status === "used").length;
  const expiredPrescriptions = prescriptions.filter((item) => item.status === "expired").length;

  return (
    <div className="p-8 max-w-7xl mx-auto">
      <div className="mb-8">
        <h1 className="mb-2">Bonjour {user?.displayName || "Patient"}</h1>
        <div className="flex items-center gap-2 text-sm text-muted-foreground">
          <div className="flex items-center gap-1.5 px-3 py-1.5 bg-[#2ECC71]/10 rounded-full">
            <Lock className="size-3.5 text-[#2ECC71]" />
            <span className="text-[#2ECC71]">Donnees verifiees sur la blockchain</span>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-8">
        <Card className="p-6 border-l-4 border-l-[#2A9D8F]">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm text-muted-foreground mb-1">Ordonnances actives</p>
              <h2 className="text-[#2A9D8F]">{activePrescriptions}</h2>
            </div>
            <div className="size-12 rounded-full bg-[#2A9D8F]/10 flex items-center justify-center">
              <FileText className="size-6 text-[#2A9D8F]" />
            </div>
          </div>
        </Card>

        <Card className="p-6 border-l-4 border-l-gray-400">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm text-muted-foreground mb-1">Ordonnances utilisees</p>
              <h2 className="text-gray-600">{usedPrescriptions}</h2>
            </div>
            <div className="size-12 rounded-full bg-gray-100 flex items-center justify-center">
              <CheckCircle className="size-6 text-gray-600" />
            </div>
          </div>
        </Card>

        <Card className="p-6 border-l-4 border-l-[#F39C12]">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm text-muted-foreground mb-1">Ordonnances expirees</p>
              <h2 className="text-[#F39C12]">{expiredPrescriptions}</h2>
            </div>
            <div className="size-12 rounded-full bg-[#F39C12]/10 flex items-center justify-center">
              <AlertCircle className="size-6 text-[#F39C12]" />
            </div>
          </div>
        </Card>
      </div>

      <div>
        <h3 className="mb-6">Mes prescriptions</h3>

        <div className="space-y-4">
          {prescriptions.map((prescription, index) => (
            <Card
              key={String(prescription.prescriptionId)}
              className="p-6 hover:shadow-md transition-shadow"
            >
              <div className="flex items-start gap-6">
                <div className="flex flex-col items-center">
                  <div
                    className={`size-3 rounded-full ${
                      prescription.status === "active"
                        ? "bg-[#2A9D8F]"
                        : prescription.status === "used"
                        ? "bg-gray-400"
                        : "bg-[#F39C12]"
                    }`}
                  />
                  {index < prescriptions.length - 1 && <div className="w-0.5 h-16 bg-gray-200 mt-2" />}
                </div>

                <div className="flex-1">
                  <div className="flex items-start justify-between mb-3">
                    <div>
                      <div className="flex items-center gap-3 mb-1">
                        <span className="text-sm text-muted-foreground">
                          {String(prescription.issuedAt || "")}
                        </span>
                        <StatusBadge
                          status={String(
                            prescription.status || "active",
                          ) as "active" | "used" | "expired"}
                        />
                      </div>
                      <h4 className="mb-1">Ordonnance - {String(prescription.doctorName || "")}</h4>
                      <p className="text-sm text-muted-foreground">
                        ID: {String(prescription.prescriptionId || "")}
                      </p>
                    </div>
                  </div>

                  <div className="flex items-center gap-4 text-sm mb-4">
                    <span className="text-muted-foreground">
                      Expire le:{" "}
                      <span className="text-foreground">{String(prescription.expiresAt || "")}</span>
                    </span>
                    {prescription.usedAt && (
                      <span className="text-muted-foreground">
                        Delivree le:{" "}
                        <span className="text-foreground">{String(prescription.usedAt || "")}</span>
                      </span>
                    )}
                  </div>

                  <Button
                    variant="outline"
                    onClick={() => navigate(`/patient/prescription/${String(prescription.prescriptionId)}`)}
                    className="border-[#2A9D8F] text-[#2A9D8F] hover:bg-[#2A9D8F] hover:text-white"
                  >
                    Voir les details
                  </Button>
                </div>
              </div>
            </Card>
          ))}
        </div>
      </div>
    </div>
  );
}
