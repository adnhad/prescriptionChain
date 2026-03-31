import { useMemo, useState } from "react";
import { useNavigate } from "react-router";
import { Loader2, Plus, Trash2 } from "lucide-react";

import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "../../components/ui/dialog";
import { Button } from "../../components/ui/button";
import { Card } from "../../components/ui/card";
import { Input } from "../../components/ui/input";
import { Label } from "../../components/ui/label";
import { useAuth } from "../../context/AuthContext";
import { api } from "../../lib/api";

interface Medication {
  id: string;
  name: string;
  dosage: string;
  duration: string;
}

function addMonths(date: Date, months: number) {
  const copy = new Date(date);
  copy.setMonth(copy.getMonth() + months);
  return copy;
}

export function CreatePrescription() {
  const navigate = useNavigate();
  const { token } = useAuth();
  const [patientFullName, setPatientFullName] = useState("");
  const [patientNationalId, setPatientNationalId] = useState("");
  const [patientIdentityId, setPatientIdentityId] = useState("");
  const [consultationDate] = useState(new Date());
  const [validityDuration, setValidityDuration] = useState("3");
  const [notes, setNotes] = useState("");
  const [medications, setMedications] = useState<Medication[]>([
    { id: "1", name: "", dosage: "", duration: "" },
  ]);
  const [isProcessing, setIsProcessing] = useState(false);
  const [showSuccess, setShowSuccess] = useState(false);
  const [error, setError] = useState("");

  const consultationDateDisplay = useMemo(
    () => consultationDate.toLocaleDateString("fr-FR"),
    [consultationDate],
  );

  const addMedication = () => {
    setMedications((current) => [
      ...current,
      { id: crypto.randomUUID(), name: "", dosage: "", duration: "" },
    ]);
  };

  const removeMedication = (id: string) => {
    setMedications((current) => current.filter((item) => item.id !== id));
  };

  const updateMedication = (id: string, field: keyof Medication, value: string) => {
    setMedications((current) =>
      current.map((item) => (item.id === id ? { ...item, [field]: value } : item)),
    );
  };

  const handleSubmit = async (event: React.FormEvent) => {
    event.preventDefault();

    if (!token) {
      return;
    }

    try {
      setError("");
      setIsProcessing(true);

      const validityMonths = Number(validityDuration);
      const expiresAt = addMonths(consultationDate, validityMonths).toISOString();
      const payload = {
        consultationDate: consultationDate.toISOString(),
        expiresAt,
        validityDurationMonths: validityMonths,
        patient: {
          fullName: patientFullName,
          nationalId: patientNationalId,
          identityId: patientIdentityId,
        },
        medications: medications.map(({ name, dosage, duration }) => ({
          name,
          dosage,
          duration,
        })),
        notes,
      };

      const created = await api.prescriptions.create(token, payload);

      setShowSuccess(true);

      setTimeout(() => {
        navigate(`/doctor/prescription/${String(created.prescriptionId)}`, {
          state: {
            prescription: created,
          },
        });
      }, 1200);
    } catch (submitError) {
      setError(submitError instanceof Error ? submitError.message : "Creation impossible");
    } finally {
      setIsProcessing(false);
    }
  };

  return (
    <div className="p-8">
      <div className="mb-8">
        <h1 className="mb-2">Nouvelle prescription</h1>
        <p className="text-muted-foreground">
          Les donnees patient seront chiffrees hors chaine puis referencees sur Fabric.
        </p>
      </div>

      <div className="max-w-4xl">
        <Card className="p-6">
          <form onSubmit={handleSubmit} className="space-y-6">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <Label htmlFor="patientFullName">Nom du patient</Label>
                <Input
                  id="patientFullName"
                  value={patientFullName}
                  onChange={(event) => setPatientFullName(event.target.value)}
                  required
                  className="mt-2"
                />
              </div>
              <div>
                <Label htmlFor="patientNationalId">Identifiant patient (NIR/CIN)</Label>
                <Input
                  id="patientNationalId"
                  value={patientNationalId}
                  onChange={(event) => setPatientNationalId(event.target.value)}
                  required
                  className="mt-2"
                />
              </div>
            </div>

            <div>
              <Label htmlFor="patientIdentity">Identite Fabric du patient</Label>
              <Input
                id="patientIdentity"
                placeholder="patient.hassan"
                value={patientIdentityId}
                onChange={(event) => setPatientIdentityId(event.target.value)}
                required
                className="mt-2"
              />
            </div>

            <div>
              <Label htmlFor="consultationDate">Date de consultation</Label>
              <Input
                id="consultationDate"
                value={consultationDateDisplay}
                disabled
                className="mt-2 bg-gray-50"
              />
            </div>

            <div>
              <div className="flex items-center justify-between mb-3">
                <Label>Medicaments prescrits</Label>
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={addMedication}
                  className="text-[#2A9D8F] border-[#2A9D8F] hover:bg-[#2A9D8F]/10"
                >
                  <Plus className="size-4 mr-2" />
                  Ajouter
                </Button>
              </div>

              <div className="space-y-4">
                {medications.map((medication) => (
                  <Card key={medication.id} className="p-4 bg-gray-50">
                    <div className="flex items-start gap-4">
                      <div className="flex-1 grid grid-cols-1 md:grid-cols-3 gap-4">
                        <div>
                          <Label htmlFor={`med-name-${medication.id}`} className="text-sm">
                            Nom
                          </Label>
                          <Input
                            id={`med-name-${medication.id}`}
                            value={medication.name}
                            onChange={(event) =>
                              updateMedication(medication.id, "name", event.target.value)
                            }
                            required
                            className="mt-1"
                          />
                        </div>
                        <div>
                          <Label htmlFor={`med-dosage-${medication.id}`} className="text-sm">
                            Dosage
                          </Label>
                          <Input
                            id={`med-dosage-${medication.id}`}
                            value={medication.dosage}
                            onChange={(event) =>
                              updateMedication(medication.id, "dosage", event.target.value)
                            }
                            required
                            className="mt-1"
                          />
                        </div>
                        <div>
                          <Label htmlFor={`med-duration-${medication.id}`} className="text-sm">
                            Duree
                          </Label>
                          <Input
                            id={`med-duration-${medication.id}`}
                            value={medication.duration}
                            onChange={(event) =>
                              updateMedication(medication.id, "duration", event.target.value)
                            }
                            required
                            className="mt-1"
                          />
                        </div>
                      </div>
                      {medications.length > 1 && (
                        <Button
                          type="button"
                          variant="ghost"
                          size="sm"
                          onClick={() => removeMedication(medication.id)}
                          className="text-[#E74C3C] hover:text-[#E74C3C] hover:bg-[#E74C3C]/10 mt-6"
                        >
                          <Trash2 className="size-4" />
                        </Button>
                      )}
                    </div>
                  </Card>
                ))}
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <Label htmlFor="validity">Duree de validite (mois)</Label>
                <Input
                  id="validity"
                  type="number"
                  min="1"
                  max="12"
                  value={validityDuration}
                  onChange={(event) => setValidityDuration(event.target.value)}
                  required
                  className="mt-2"
                />
              </div>
              <div>
                <Label htmlFor="notes">Notes</Label>
                <Input
                  id="notes"
                  value={notes}
                  onChange={(event) => setNotes(event.target.value)}
                  className="mt-2"
                />
              </div>
            </div>

            {error && <p className="text-sm text-[#E74C3C]">{error}</p>}

            <div className="flex justify-end pt-4">
              <Button
                type="submit"
                disabled={isProcessing}
                className="bg-[#2A9D8F] hover:bg-[#238276] text-white"
                size="lg"
              >
                {isProcessing ? (
                  <>
                    <Loader2 className="size-5 mr-2 animate-spin" />
                    Enregistrement...
                  </>
                ) : (
                  "Enregistrer sur Fabric"
                )}
              </Button>
            </div>
          </form>
        </Card>
      </div>

      <Dialog open={showSuccess} onOpenChange={setShowSuccess}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2 text-[#2ECC71]">
              <div className="size-12 rounded-full bg-[#2ECC71]/10 flex items-center justify-center">
                <svg
                  className="size-6 text-[#2ECC71]"
                  fill="none"
                  stroke="currentColor"
                  viewBox="0 0 24 24"
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth={2}
                    d="M5 13l4 4L19 7"
                  />
                </svg>
              </div>
              Succes
            </DialogTitle>
            <DialogDescription>
              L'ordonnance a ete enregistree sur Hyperledger Fabric.
            </DialogDescription>
          </DialogHeader>
        </DialogContent>
      </Dialog>
    </div>
  );
}
