import { useState } from "react";
import { useNavigate } from "react-router";
import { AlertTriangle, Lock, Shield } from "lucide-react";

import { Card } from "../../components/ui/card";
import { Button } from "../../components/ui/button";
import { Input } from "../../components/ui/input";
import { Label } from "../../components/ui/label";
import { useAuth } from "../../context/AuthContext";

export function AdminLogin() {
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
      await authenticate("admin", identityId, secret);
      navigate("/admin");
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
          <Shield className="size-12 text-[#264653]" />
        </div>

        <h1 className="text-center mb-2">Administration</h1>
        <h2 className="text-center text-muted-foreground mb-8">
          Gestion des identites permissionnees
        </h2>

        <div className="space-y-4">
          <div>
            <Label htmlFor="admin-identity">Identite Fabric</Label>
            <Input
              id="admin-identity"
              value={identityId}
              onChange={(event) => setIdentityId(event.target.value)}
              placeholder="admin.local"
              className="mt-2"
            />
          </div>
          <div>
            <Label htmlFor="admin-secret">Secret d'enrolement</Label>
            <Input
              id="admin-secret"
              type="password"
              value={secret}
              onChange={(event) => setSecret(event.target.value)}
              placeholder="adminpw-local"
              className="mt-2"
            />
          </div>
        </div>

        {error && <p className="text-sm text-[#E74C3C] mt-4">{error}</p>}

        <Button
          onClick={handleLogin}
          disabled={!identityId || !secret || isSubmitting}
          className="w-full mt-6 bg-[#264653] hover:bg-[#1f3943] text-white"
          size="lg"
        >
          {isSubmitting ? "Verification..." : "Acceder au panneau admin"}
        </Button>

        <div className="p-4 mt-6 bg-red-50 rounded-lg border border-red-200">
          <div className="flex items-start gap-2">
            <AlertTriangle className="size-4 text-red-600 mt-0.5 flex-shrink-0" />
            <div className="text-xs text-red-900">
              <p className="font-medium mb-1">Acces restreint</p>
              <p>Seules les identites Fabric approuvees peuvent gerer les professionnels.</p>
            </div>
          </div>
        </div>

        <div className="space-y-3 text-sm text-muted-foreground mt-4">
          <div className="flex items-start gap-2">
            <Shield className="size-4 text-[#264653] mt-0.5 flex-shrink-0" />
            <p>L'autorisation est verifiee via le registre Hyperledger Fabric.</p>
          </div>
          <div className="flex items-start gap-2">
            <Lock className="size-4 text-[#264653] mt-0.5 flex-shrink-0" />
            <p>Toutes les operations sont journalisees sur la chaine.</p>
          </div>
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
