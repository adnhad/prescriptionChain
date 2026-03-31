import { useEffect, useState } from "react";
import { useLocation, useNavigate, useParams } from "react-router";
import { CheckCircle, Copy, Download, Home } from "lucide-react";
import { toast } from "sonner";

import { Button } from "../../components/ui/button";
import { Card } from "../../components/ui/card";
import { useAuth } from "../../context/AuthContext";
import { api } from "../../lib/api";

type PrescriptionView = Record<string, unknown>;

export function PrescriptionConfirmation() {
  const { id } = useParams();
  const location = useLocation();
  const navigate = useNavigate();
  const { token } = useAuth();
  const [prescription, setPrescription] = useState<PrescriptionView | null>(
    (location.state as { prescription?: PrescriptionView } | null)?.prescription || null,
  );

  useEffect(() => {
    if (!id || !token || prescription) {
      return;
    }

    void api.prescriptions.getById(token, id).then(setPrescription).catch(console.error);
  }, [id, prescription, token]);

  const handleCopyId = async () => {
    await navigator.clipboard.writeText(id || "");
    toast.success("ID copie dans le presse-papier");
  };

  const handleDownloadQR = () => {
    if (!prescription?.qrCodeDataUrl) {
      return;
    }

    const anchor = document.createElement("a");
    anchor.href = String(prescription.qrCodeDataUrl);
    anchor.download = `prescription-${id}.png`;
    anchor.click();
    toast.success("QR telecharge");
  };

  return (
    <div className="p-8">
      <div className="bg-[#2ECC71]/10 border border-[#2ECC71]/20 rounded-lg p-4 mb-8">
        <div className="flex items-center gap-3 text-[#2ECC71]">
          <CheckCircle className="size-6" />
          <div>
            <h3 className="text-[#2ECC71]">Ordonnance creee avec succes</h3>
            <p className="text-sm text-[#2ECC71]/80 mt-1">
              L'ordonnance a ete enregistree sur Hyperledger Fabric.
            </p>
          </div>
        </div>
      </div>

      <div className="max-w-2xl mx-auto">
        <Card className="p-8">
          <div className="text-center mb-8">
            <h2 className="mb-2">Ordonnance electronique</h2>
            <p className="text-muted-foreground">
              Le pharmacien peut scanner ce QR code pour verifier l'authenticite.
            </p>
          </div>

          <div className="flex justify-center mb-8">
            <div className="size-64 bg-white border-2 border-gray-200 rounded-lg flex items-center justify-center p-2">
              {prescription?.qrCodeDataUrl ? (
                <img
                  src={String(prescription.qrCodeDataUrl)}
                  alt="QR code ordonnance"
                  className="size-full object-contain"
                />
              ) : (
                <p className="text-sm text-muted-foreground">Chargement du QR code...</p>
              )}
            </div>
          </div>

          <div className="bg-gray-50 rounded-lg p-4 mb-6">
            <p className="text-sm text-muted-foreground mb-2">Identifiant unique</p>
            <div className="flex items-center justify-between gap-4">
              <code className="text-lg font-mono break-all">{id}</code>
              <Button
                variant="ghost"
                size="sm"
                onClick={handleCopyId}
                className="text-[#2A9D8F] hover:text-[#2A9D8F] hover:bg-[#2A9D8F]/10"
              >
                <Copy className="size-4 mr-2" />
                Copier
              </Button>
            </div>
          </div>

          <div className="flex flex-col sm:flex-row gap-3">
            <Button
              onClick={handleDownloadQR}
              className="flex-1 bg-[#2A9D8F] hover:bg-[#238276] text-white"
            >
              <Download className="size-4 mr-2" />
              Telecharger le QR
            </Button>
            <Button onClick={handleCopyId} variant="outline" className="flex-1">
              <Copy className="size-4 mr-2" />
              Copier l'ID
            </Button>
            <Button onClick={() => navigate("/doctor")} variant="outline" className="flex-1">
              <Home className="size-4 mr-2" />
              Tableau de bord
            </Button>
          </div>
        </Card>
      </div>
    </div>
  );
}
