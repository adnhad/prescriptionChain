import { useEffect, useState } from "react";
import { useNavigate, useParams } from "react-router";
import { ArrowLeft, Calendar, Clock, Download, FileText, Lock, MapPin, QrCode, User } from "lucide-react";

import { StatusBadge } from "../../components/StatusBadge";
import { Button } from "../../components/ui/button";
import { Card } from "../../components/ui/card";
import { useAuth } from "../../context/AuthContext";
import { api } from "../../lib/api";

type PrescriptionView = Record<string, unknown>;

export function PrescriptionDetail() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { token } = useAuth();
  const [prescription, setPrescription] = useState<PrescriptionView | null>(null);

  useEffect(() => {
    if (!id || !token) {
      return;
    }

    void api.prescriptions.getById(token, id).then(setPrescription).catch(console.error);
  }, [id, token]);

  if (!prescription) {
    return (
      <div className="p-8">
        <Card className="p-12 text-center">
          <h2 className="mb-4">Chargement de l'ordonnance...</h2>
          <Button onClick={() => navigate("/patient")}>Retour au tableau de bord</Button>
        </Card>
      </div>
    );
  }

  const details = (prescription.details || {}) as Record<string, unknown>;
  const doctor = (details.doctor || {}) as Record<string, unknown>;
  const patient = (details.patient || {}) as Record<string, unknown>;
  const medications = (details.medications || []) as Array<Record<string, unknown>>;
  const qrCodeDataUrl = String(prescription.qrCodeDataUrl || "");

  return (
    <div className="p-8 max-w-4xl mx-auto">
      <Button variant="ghost" onClick={() => navigate("/patient")} className="mb-6">
        <ArrowLeft className="size-4 mr-2" />
        Retour au tableau de bord
      </Button>

      <div className="mb-6">
        <div className="flex items-start justify-between mb-4">
          <div>
            <h1 className="mb-2">Detail de l'ordonnance</h1>
            <p className="text-sm text-muted-foreground">ID: {String(prescription.prescriptionId)}</p>
          </div>
          <StatusBadge
            status={String(prescription.status || "active") as "active" | "used" | "expired"}
          />
        </div>
      </div>

      <Card className="p-4 mb-6 bg-[#2ECC71]/5 border-[#2ECC71]/20">
        <div className="flex items-start gap-3">
          <Lock className="size-5 text-[#2ECC71] mt-0.5 flex-shrink-0" />
          <div className="flex-1">
            <h4 className="text-[#2ECC71] mb-1">Verifiee sur la blockchain</h4>
            <p className="text-xs text-muted-foreground mb-2">
              Hash on-chain: {String(prescription.prescriptionHash || "")}
            </p>
            <div className="p-2 bg-white rounded border border-[#2ECC71]/20">
              <p className="text-xs font-mono break-all text-muted-foreground">
                CID off-chain: {String(prescription.prescriptionCid || "")}
              </p>
            </div>
          </div>
        </div>
      </Card>

      <div className="grid gap-6">
        {qrCodeDataUrl && (
          <Card className="p-6">
            <h3 className="mb-4 flex items-center gap-2">
              <QrCode className="size-5 text-[#2A9D8F]" />
              QR de verification
            </h3>
            <div className="flex flex-col items-center gap-4 md:flex-row md:items-start">
              <img
                src={qrCodeDataUrl}
                alt={`QR ordonnance ${String(prescription.prescriptionId)}`}
                className="size-48 rounded-lg border bg-white p-3"
              />
              <div className="text-sm text-muted-foreground">
                <p className="mb-2">
                  Ce QR permet au pharmacien de retrouver rapidement cette ordonnance.
                </p>
                <p>
                  ID de reference: <span className="font-mono text-foreground">{String(prescription.prescriptionId)}</span>
                </p>
                <Button asChild className="mt-4 bg-[#2A9D8F] hover:bg-[#238276] text-white">
                  <a
                    href={qrCodeDataUrl}
                    download={`prescription-${String(prescription.prescriptionId)}.png`}
                  >
                    <Download className="size-4 mr-2" />
                    Telecharger le QR
                  </a>
                </Button>
              </div>
            </div>
          </Card>
        )}

        <Card className="p-6">
          <h3 className="mb-4 flex items-center gap-2">
            <User className="size-5 text-[#2A9D8F]" />
            Medecin prescripteur
          </h3>
          <div className="space-y-2">
            <div className="flex justify-between">
              <span className="text-muted-foreground">Nom:</span>
              <span className="font-medium">{String(doctor.fullName || "")}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-muted-foreground">Specialite:</span>
              <span>{String(doctor.specialty || "")}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-muted-foreground">Licence:</span>
              <span>{String(doctor.licenseNumber || "")}</span>
            </div>
          </div>
        </Card>

        <Card className="p-6">
          <h3 className="mb-4 flex items-center gap-2">
            <Calendar className="size-5 text-[#2A9D8F]" />
            Dates
          </h3>
          <div className="space-y-2">
            <div className="flex justify-between">
              <span className="text-muted-foreground">Date d'emission:</span>
              <span className="font-medium">{String(prescription.issuedAt || "")}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-muted-foreground">Date d'expiration:</span>
              <span>{String(prescription.expiresAt || "")}</span>
            </div>
            {prescription.usedAt && (
              <div className="flex justify-between">
                <span className="text-muted-foreground">Date de delivrance:</span>
                <span className="font-medium text-[#2ECC71]">{String(prescription.usedAt)}</span>
              </div>
            )}
          </div>
        </Card>

        <Card className="p-6">
          <h3 className="mb-4 flex items-center gap-2">
            <FileText className="size-5 text-[#2A9D8F]" />
            Patient et medicaments
          </h3>
          <div className="mb-4 text-sm text-muted-foreground">
            Patient: {String(patient.fullName || "")} - {String(patient.nationalId || "")}
          </div>
          <div className="space-y-4">
            {medications.map((medication, index) => (
              <div key={index} className="p-4 bg-gray-50 rounded-lg">
                <h4 className="mb-2">{String(medication.name || "")}</h4>
                <div className="space-y-1 text-sm">
                  <div className="flex gap-2">
                    <span className="text-muted-foreground">Posologie:</span>
                    <span>{String(medication.dosage || "")}</span>
                  </div>
                  <div className="flex gap-2">
                    <span className="text-muted-foreground">Duree:</span>
                    <span>{String(medication.duration || "")}</span>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </Card>

        {prescription.status === "used" && (
          <Card className="p-6">
            <h3 className="mb-4 flex items-center gap-2">
              <Clock className="size-5 text-[#2A9D8F]" />
              Delivrance
            </h3>
            <div className="flex items-start gap-2 text-sm">
              <MapPin className="size-4 text-[#2ECC71] mt-0.5 flex-shrink-0" />
              <div>
                <p className="font-medium">Identite pharmacien</p>
                <p className="text-muted-foreground">{String(prescription.pharmacistIdentity || "")}</p>
              </div>
            </div>
          </Card>
        )}
      </div>
    </div>
  );
}
