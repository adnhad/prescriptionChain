import { useEffect, useMemo, useRef, useState } from "react";
import { useLocation } from "react-router";
import jsQR from "jsqr";
import {
  AlertTriangle,
  Camera,
  CheckCircle,
  Loader2,
  Search,
  XCircle,
} from "lucide-react";
import { toast } from "sonner";

import { Button } from "../../components/ui/button";
import { Card } from "../../components/ui/card";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "../../components/ui/dialog";
import { Input } from "../../components/ui/input";
import { Label } from "../../components/ui/label";
import { useAuth } from "../../context/AuthContext";
import { api } from "../../lib/api";

type PrescriptionView = Record<string, unknown>;

export function VerifyPrescription() {
  const location = useLocation();
  const { token } = useAuth();
  const [prescriptionId, setPrescriptionId] = useState(
    new URLSearchParams(location.search).get("id") || "",
  );
  const [isSearching, setIsSearching] = useState(false);
  const [prescriptionData, setPrescriptionData] = useState<PrescriptionView | null>(null);
  const [showConfirmDialog, setShowConfirmDialog] = useState(false);
  const [isDelivering, setIsDelivering] = useState(false);
  const [isScanning, setIsScanning] = useState(false);
  const [scanSupported, setScanSupported] = useState(false);
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const mediaStreamRef = useRef<MediaStream | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const scanningActiveRef = useRef(false);

  useEffect(() => {
    setScanSupported(Boolean(navigator.mediaDevices?.getUserMedia));
  }, []);

  useEffect(() => {
    if (!prescriptionId || !token) {
      return;
    }

    void handleSearch(prescriptionId);
  }, [prescriptionId, token]);

  useEffect(() => stopScanner, []);

  const status = String(prescriptionData?.status || "");

  const title = useMemo(() => {
    if (status === "active") {
      return "ORDONNANCE VALIDE";
    }
    if (status === "used") {
      return "ORDONNANCE DEJA UTILISEE";
    }
    return "ORDONNANCE EXPIREE";
  }, [status]);

  const stopScanner = () => {
    scanningActiveRef.current = false;
    mediaStreamRef.current?.getTracks().forEach((track) => track.stop());
    mediaStreamRef.current = null;

    if (videoRef.current) {
      videoRef.current.srcObject = null;
    }

    setIsScanning(false);
  };

  const handleSearch = async (value = prescriptionId) => {
    if (!token || !value) {
      return;
    }

    try {
      setIsSearching(true);
      const result = await api.prescriptions.getById(token, value);
      setPrescriptionData(result);
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Verification impossible");
      setPrescriptionData(null);
    } finally {
      setIsSearching(false);
    }
  };

  const handleDeliver = () => {
    setShowConfirmDialog(true);
  };

  const confirmDeliver = async () => {
    if (!token || !prescriptionData?.prescriptionId) {
      return;
    }

    try {
      setIsDelivering(true);
      const updated = await api.prescriptions.dispense(token, String(prescriptionData.prescriptionId));
      const refreshed = await api.prescriptions.getById(token, String(updated.prescriptionId));
      setPrescriptionData(refreshed);
      toast.success("Ordonnance marquee comme utilisee");
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Delivrance impossible");
    } finally {
      setIsDelivering(false);
      setShowConfirmDialog(false);
    }
  };

  const handleScanQR = async () => {
    if (!scanSupported) {
      toast.info("Le scan camera n'est pas disponible dans ce navigateur.");
      return;
    }

    if (scanningActiveRef.current) {
      return;
    }

    try {
      const detector =
        "BarcodeDetector" in window
          ? new BarcodeDetector({ formats: ["qr_code"] })
          : null;
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: "environment" },
      });

      mediaStreamRef.current = stream;
      scanningActiveRef.current = true;
      setIsScanning(true);

      await new Promise<void>((resolve) => {
        requestAnimationFrame(() => resolve());
      });

      const videoElement = videoRef.current;

      if (!videoElement) {
        stopScanner();
        toast.error("Impossible d'initialiser l'aperçu camera.");
        return;
      }

      videoElement.srcObject = stream;
      await videoElement.play();

      const scan = async () => {
        const activeVideo = videoRef.current;

        if (!activeVideo || !scanningActiveRef.current) {
          return;
        }

        let rawValue = "";

        if (detector) {
          const codes = await detector.detect(activeVideo);
          rawValue = codes[0]?.rawValue || "";
        } else {
          const canvas = canvasRef.current;

          if (!canvas || activeVideo.readyState < HTMLMediaElement.HAVE_CURRENT_DATA) {
            requestAnimationFrame(() => {
              void scan();
            });
            return;
          }

          const width = activeVideo.videoWidth;
          const height = activeVideo.videoHeight;

          if (!width || !height) {
            requestAnimationFrame(() => {
              void scan();
            });
            return;
          }

          canvas.width = width;
          canvas.height = height;

          const context = canvas.getContext("2d", { willReadFrequently: true });

          if (!context) {
            stopScanner();
            toast.error("Impossible d'initialiser l'analyse QR.");
            return;
          }

          context.drawImage(activeVideo, 0, 0, width, height);
          const imageData = context.getImageData(0, 0, width, height);
          rawValue = jsQR(imageData.data, width, height)?.data || "";
        }

        if (rawValue) {
          try {
            const raw = rawValue;
            const parsed = JSON.parse(raw) as { prescriptionId?: string };
            const resolvedId = parsed.prescriptionId || raw;
            setPrescriptionId(resolvedId);
            stopScanner();
            await handleSearch(resolvedId);
            return;
          } catch {
            setPrescriptionId(rawValue);
            stopScanner();
            await handleSearch(rawValue);
            return;
          }
        }

        requestAnimationFrame(() => {
          void scan();
        });
      };

      void scan();
    } catch (error) {
      stopScanner();
      toast.error(error instanceof Error ? error.message : "Impossible d'acceder a la camera.");
    }
  };

  const details = (prescriptionData?.details || {}) as Record<string, unknown>;
  const medications = (details.medications || []) as Array<Record<string, unknown>>;

  return (
    <div className="p-8">
      <div className="mb-8">
        <h1 className="mb-2">Verifier une ordonnance</h1>
        <p className="text-muted-foreground">
          Scanner un QR code ou saisir l'identifiant pour interroger la blockchain.
        </p>
      </div>

      <div className="max-w-4xl">
        <Card className="p-6 mb-6">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div>
              <Label className="mb-3 block">Scanner le QR code</Label>
              <div
                className="border-2 border-dashed border-gray-300 rounded-lg p-8 flex flex-col items-center justify-center hover:border-[#2A9D8F] transition-colors cursor-pointer"
                onClick={() => void handleScanQR()}
              >
                <Camera className="size-16 text-gray-400 mb-4" />
                <p className="text-sm text-muted-foreground text-center">
                  {scanSupported ? "Cliquez pour activer la camera" : "Scan non supporte ici"}
                </p>
              </div>
              {isScanning && (
                <div className="mt-4">
                  <video ref={videoRef} className="w-full rounded-lg border" muted playsInline />
                  <canvas ref={canvasRef} className="hidden" />
                  <Button variant="outline" className="mt-2 w-full" onClick={stopScanner}>
                    Arreter le scan
                  </Button>
                </div>
              )}
            </div>

            <div>
              <Label htmlFor="prescriptionId" className="mb-3 block">
                Saisir l'ID de l'ordonnance
              </Label>
              <div className="space-y-3">
                <Input
                  id="prescriptionId"
                  placeholder="UUID de l'ordonnance"
                  value={prescriptionId}
                  onChange={(event) => setPrescriptionId(event.target.value)}
                />
                <Button
                  onClick={() => void handleSearch()}
                  disabled={!prescriptionId || isSearching}
                  className="w-full bg-[#2A9D8F] hover:bg-[#238276] text-white"
                >
                  {isSearching ? (
                    <>
                      <Loader2 className="size-4 mr-2 animate-spin" />
                      Recherche...
                    </>
                  ) : (
                    <>
                      <Search className="size-4 mr-2" />
                      Rechercher
                    </>
                  )}
                </Button>
              </div>
            </div>
          </div>
        </Card>

        {prescriptionData && (
          <Card
            className={`p-6 border-2 ${
              status === "active"
                ? "border-[#2ECC71] bg-[#2ECC71]/5"
                : status === "used"
                ? "border-[#E74C3C] bg-[#E74C3C]/5"
                : "border-[#F39C12] bg-[#F39C12]/5"
            }`}
          >
            <div
              className={`flex items-center gap-3 mb-6 pb-6 border-b ${
                status === "active"
                  ? "border-[#2ECC71]/20"
                  : status === "used"
                  ? "border-[#E74C3C]/20"
                  : "border-[#F39C12]/20"
              }`}
            >
              {status === "active" ? (
                <CheckCircle className="size-6 text-[#2ECC71]" />
              ) : status === "used" ? (
                <XCircle className="size-6 text-[#E74C3C]" />
              ) : (
                <AlertTriangle className="size-6 text-[#F39C12]" />
              )}
              <div>
                <h3 className={status === "active" ? "text-[#2ECC71]" : status === "used" ? "text-[#E74C3C]" : "text-[#F39C12]"}>
                  {title}
                </h3>
                <p className="text-sm text-muted-foreground">
                  Hash: {String(prescriptionData.prescriptionHash || "")}
                </p>
              </div>
            </div>

            <div className="space-y-4 mb-6">
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <p className="text-sm text-muted-foreground">Medecin prescripteur</p>
                  <p>{String((details.doctor as Record<string, unknown> | undefined)?.fullName || "")}</p>
                </div>
                <div>
                  <p className="text-sm text-muted-foreground">Patient</p>
                  <p>{String((details.patient as Record<string, unknown> | undefined)?.fullName || "")}</p>
                </div>
                <div>
                  <p className="text-sm text-muted-foreground">Date de prescription</p>
                  <p>{String(prescriptionData.issuedAt || "")}</p>
                </div>
                <div>
                  <p className="text-sm text-muted-foreground">Valide jusqu'au</p>
                  <p>{String(prescriptionData.expiresAt || "")}</p>
                </div>
              </div>

              <div>
                <p className="text-sm text-muted-foreground mb-2">Medicaments prescrits</p>
                <div className="space-y-2">
                  {medications.map((medication, index) => (
                    <Card key={index} className="p-3 bg-white">
                      <p>{String(medication.name || "")}</p>
                      <p className="text-sm text-muted-foreground">
                        {String(medication.dosage || "")} - {String(medication.duration || "")}
                      </p>
                    </Card>
                  ))}
                </div>
              </div>
            </div>

            {status === "active" && (
              <Button
                onClick={handleDeliver}
                className="w-full bg-[#2ECC71] hover:bg-[#27AE60] text-white"
                size="lg"
              >
                Delivrer et marquer comme utilisee
              </Button>
            )}
          </Card>
        )}
      </div>

      <Dialog open={showConfirmDialog} onOpenChange={setShowConfirmDialog}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Confirmer la delivrance</DialogTitle>
            <DialogDescription>
              Cette action est irreversible et sera enregistree sur Hyperledger Fabric.
            </DialogDescription>
          </DialogHeader>
          <DialogFooter className="gap-2 sm:gap-0">
            <Button
              variant="outline"
              onClick={() => setShowConfirmDialog(false)}
              disabled={isDelivering}
            >
              Annuler
            </Button>
            <Button
              onClick={confirmDeliver}
              disabled={isDelivering}
              className="bg-[#2ECC71] hover:bg-[#27AE60] text-white"
            >
              {isDelivering ? (
                <>
                  <Loader2 className="size-4 mr-2 animate-spin" />
                  Enregistrement...
                </>
              ) : (
                "Confirmer la transaction"
              )}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
