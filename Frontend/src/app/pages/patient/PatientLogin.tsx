import { useState } from "react";
import { useNavigate } from "react-router";
import { Activity, Lock, Shield } from "lucide-react";

import { Card } from "../../components/ui/card";
import { Button } from "../../components/ui/button";
import { Input } from "../../components/ui/input";
import { Label } from "../../components/ui/label";
import { useAuth } from "../../context/AuthContext";

export function PatientLogin() {
  const [identityId, setIdentityId] = useState("");
  const [secret, setSecret] = useState("");
  const [error, setError] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const navigate = useNavigate();
  const { authenticate } = useAuth();

  const handleLogin = async () => {
    try {
      setIsSubmitting(true);
      setError("");
      await authenticate("patient", identityId, secret);
      navigate("/patient");
    } catch (loginError) {
      setError(loginError instanceof Error ? loginError.message : "Connexion impossible");
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-background p-4">
      <Card className="w-full max-w-md p-8 shadow-lg">
        <div className="flex justify-center mb-6">
          <Activity className="size-12 text-[#2A9D8F]" />
        </div>

        <h1 className="text-center mb-2">PrescriptionChain</h1>
        <h2 className="text-center text-muted-foreground mb-8">Espace Patient</h2>

        <div className="space-y-4">
          <div>
            <Label htmlFor="patient-identity">Identite Fabric</Label>
            <Input
              id="patient-identity"
              value={identityId}
              onChange={(event) => setIdentityId(event.target.value)}
              placeholder="patient.hassan"
              className="mt-2"
            />
          </div>
          <div>
            <Label htmlFor="patient-secret">Secret d'enrolement</Label>
            <Input
              id="patient-secret"
              type="password"
              value={secret}
              onChange={(event) => setSecret(event.target.value)}
              placeholder="patientpw-local"
              className="mt-2"
            />
          </div>
        </div>

        {error && <p className="text-sm text-[#E74C3C] mt-4">{error}</p>}

        <Button
          onClick={handleLogin}
          disabled={!identityId || !secret || isSubmitting}
          className="w-full mt-6 bg-[#2A9D8F] hover:bg-[#238276] text-white"
          size="lg"
        >
          {isSubmitting ? "Connexion..." : "Acceder a mon espace"}
        </Button>

        <div className="mt-6 p-4 bg-[#2A9D8F]/5 rounded-lg border border-[#2A9D8F]/20">
          <div className="flex items-start gap-2">
            <Lock className="size-4 text-[#2A9D8F] mt-0.5 flex-shrink-0" />
            <p className="text-xs text-muted-foreground">
              Vos donnees medicales restent hors chaine et seules les references verifiees sont
              stockees sur Hyperledger Fabric.
            </p>
          </div>
        </div>

        <div className="mt-4 text-sm text-muted-foreground flex items-start gap-2">
          <Shield className="size-4 text-[#2A9D8F] mt-0.5 flex-shrink-0" />
          <p>
            L'acces est controle par une identite Hyperledger Fabric permissionnee.
          </p>
        </div>

        <Button
          variant="ghost"
          onClick={() => navigate("/")}
          className="w-full mt-4 text-muted-foreground"
        >
          Retour a la page de connexion
        </Button>
      </Card>
    </div>
  );
}
