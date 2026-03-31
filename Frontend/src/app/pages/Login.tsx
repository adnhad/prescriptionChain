import { useState } from "react";
import { useNavigate } from "react-router";
import { Activity, Shield } from "lucide-react";

import { Card } from "../components/ui/card";
import { Button } from "../components/ui/button";
import { Input } from "../components/ui/input";
import { Label } from "../components/ui/label";
import { useAuth } from "../context/AuthContext";

type ProfessionalRole = "doctor" | "pharmacist";

export function Login() {
  const [selectedRole, setSelectedRole] = useState<ProfessionalRole | null>(null);
  const [identityId, setIdentityId] = useState("");
  const [secret, setSecret] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState("");
  const navigate = useNavigate();
  const { authenticate } = useAuth();

  const handleLogin = async () => {
    if (!selectedRole) {
      return;
    }

    try {
      setIsSubmitting(true);
      setError("");
      const user = await authenticate(selectedRole, identityId, secret);
      navigate(user.role === "doctor" ? "/doctor" : "/pharmacist");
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
        <h2 className="text-center text-muted-foreground mb-8">
          Connexion des professionnels via identite Fabric
        </h2>

        <div className="space-y-4 mb-6">
          {[
            {
              role: "doctor" as const,
              title: "Je suis Medecin",
              subtitle: "Creer et suivre des ordonnances signees par Fabric",
            },
            {
              role: "pharmacist" as const,
              title: "Je suis Pharmacien",
              subtitle: "Verifier et delivrer des ordonnances",
            },
          ].map((item) => (
            <button
              key={item.role}
              onClick={() => setSelectedRole(item.role)}
              className={`w-full p-4 rounded-lg border-2 transition-all text-left ${
                selectedRole === item.role
                  ? "border-[#2A9D8F] bg-[#2A9D8F]/5"
                  : "border-gray-200 hover:border-[#2A9D8F]/50"
              }`}
            >
              <div className="font-medium">{item.title}</div>
              <div className="text-sm text-muted-foreground">{item.subtitle}</div>
            </button>
          ))}
        </div>

        <div className="space-y-4 mb-6">
          <div>
            <Label htmlFor="identityId">Identite Fabric</Label>
            <Input
              id="identityId"
              value={identityId}
              onChange={(event) => setIdentityId(event.target.value)}
              placeholder="doctor.karim"
              className="mt-2"
            />
          </div>
          <div>
            <Label htmlFor="secret">Secret d'enrolement</Label>
            <Input
              id="secret"
              type="password"
              value={secret}
              onChange={(event) => setSecret(event.target.value)}
              placeholder="doctorpw-local"
              className="mt-2"
            />
          </div>
        </div>

        {error && <p className="text-sm text-[#E74C3C] mb-4">{error}</p>}

        <Button
          onClick={handleLogin}
          disabled={!selectedRole || !identityId || !secret || isSubmitting}
          className="w-full bg-[#2A9D8F] hover:bg-[#238276] text-white"
        >
          <Shield className="size-4 mr-2" />
          {isSubmitting ? "Connexion..." : "Se connecter"}
        </Button>

        <p className="text-center text-sm text-muted-foreground mt-6">
          Authentification basee sur des identites Hyperledger Fabric enrolees localement.
        </p>

        <div className="mt-4 flex flex-col gap-2 text-center">
          <button
            onClick={() => navigate("/patient/login")}
            className="text-xs text-muted-foreground hover:text-[#264653] transition-colors underline"
          >
            Acces Patient
          </button>
          <button
            onClick={() => navigate("/admin/login")}
            className="text-xs text-muted-foreground hover:text-[#264653] transition-colors underline"
          >
            Acces Administration
          </button>
        </div>
      </Card>
    </div>
  );
}
