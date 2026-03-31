import { useEffect, useState } from "react";
import { useNavigate } from "react-router";
import { LogOut, Mail, MapPin, Phone, Shield, User } from "lucide-react";

import { Button } from "../components/ui/button";
import { Card } from "../components/ui/card";
import { Input } from "../components/ui/input";
import { Label } from "../components/ui/label";
import { useAuth } from "../context/AuthContext";
import { api } from "../lib/api";

type ProfileState = Record<string, unknown>;

export function Profile() {
  const navigate = useNavigate();
  const { logout, refreshUser, token, user } = useAuth();
  const [profile, setProfile] = useState<ProfileState>({});
  const [isSaving, setIsSaving] = useState(false);

  useEffect(() => {
    if (!token) {
      return;
    }

    void api.professionals.me(token).then(setProfile).catch(console.error);
  }, [token]);

  const handleChange = (field: string, value: string) => {
    setProfile((current) => ({ ...current, [field]: value }));
  };

  const handleSave = async () => {
    if (!token) {
      return;
    }

    setIsSaving(true);
    await api.professionals.updateMe(token, profile);
    await refreshUser();
    setIsSaving(false);
  };

  const handleLogout = () => {
    logout();
    navigate(user?.role === "admin" ? "/admin/login" : user?.role === "patient" ? "/patient/login" : "/");
  };

  return (
    <div className="p-8">
      <div className="mb-8">
        <h1 className="mb-2">Mon profil</h1>
        <p className="text-muted-foreground">Gerer vos informations de compte</p>
      </div>

      <div className="max-w-3xl">
        <Card className="p-6 mb-6">
          <div className="flex items-start gap-6 mb-6 pb-6 border-b">
            <div className="size-20 rounded-full bg-[#2A9D8F]/10 flex items-center justify-center">
              <User className="size-10 text-[#2A9D8F]" />
            </div>
            <div className="flex-1">
              <h2 className="mb-1">{String(profile.fullName || user?.displayName || "")}</h2>
              <p className="text-muted-foreground mb-3">{String(user?.role || "")}</p>
              <div className="flex items-center gap-2 text-sm">
                <Shield className="size-4 text-[#2ECC71]" />
                <span className="text-[#2ECC71]">Compte verifie</span>
              </div>
            </div>
          </div>

          <div className="space-y-4">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <Label htmlFor="fullName">
                  <User className="size-4 inline mr-2" />
                  Nom complet
                </Label>
                <Input
                  id="fullName"
                  value={String(profile.fullName || user?.displayName || "")}
                  onChange={(event) => handleChange("fullName", event.target.value)}
                  className="mt-2"
                />
              </div>

              <div>
                <Label htmlFor="license">
                  <Shield className="size-4 inline mr-2" />
                  Licence / identifiant
                </Label>
                <Input
                  id="license"
                  value={String(profile.licenseNumber || user?.licenseNumber || user?.identityId || "")}
                  className="mt-2"
                  disabled
                />
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <Label htmlFor="email">
                  <Mail className="size-4 inline mr-2" />
                  Email
                </Label>
                <Input
                  id="email"
                  type="email"
                  value={String(profile.email || "")}
                  onChange={(event) => handleChange("email", event.target.value)}
                  className="mt-2"
                />
              </div>

              <div>
                <Label htmlFor="phone">
                  <Phone className="size-4 inline mr-2" />
                  Telephone
                </Label>
                <Input
                  id="phone"
                  type="tel"
                  value={String(profile.phone || "")}
                  onChange={(event) => handleChange("phone", event.target.value)}
                  className="mt-2"
                />
              </div>
            </div>

            <div>
              <Label htmlFor="address">
                <MapPin className="size-4 inline mr-2" />
                Adresse
              </Label>
              <Input
                id="address"
                value={String(profile.address || "")}
                onChange={(event) => handleChange("address", event.target.value)}
                className="mt-2"
              />
            </div>

            {user?.role === "doctor" && (
              <div>
                <Label htmlFor="specialty">Specialite</Label>
                <Input
                  id="specialty"
                  value={String(profile.specialty || "")}
                  onChange={(event) => handleChange("specialty", event.target.value)}
                  className="mt-2"
                />
              </div>
            )}
          </div>

          <div className="flex gap-3 mt-6">
            <Button
              className="bg-[#2A9D8F] hover:bg-[#238276] text-white"
              onClick={() => void handleSave()}
              disabled={isSaving}
            >
              {isSaving ? "Enregistrement..." : "Enregistrer les modifications"}
            </Button>
          </div>
        </Card>

        <Card className="p-6 mb-6">
          <h3 className="mb-4">Informations blockchain</h3>
          <div className="space-y-3">
            <div className="flex justify-between items-center py-2">
              <span className="text-muted-foreground">Identite Fabric</span>
              <code className="text-sm bg-gray-100 px-3 py-1 rounded">{user?.identityId}</code>
            </div>
            <div className="flex justify-between items-center py-2">
              <span className="text-muted-foreground">Reseau</span>
              <span>Hyperledger Fabric</span>
            </div>
          </div>
        </Card>

        <Button
          variant="outline"
          onClick={handleLogout}
          className="w-full text-[#E74C3C] border-[#E74C3C] hover:bg-[#E74C3C]/10 hover:text-[#E74C3C]"
        >
          <LogOut className="size-4 mr-2" />
          Se deconnecter
        </Button>
      </div>
    </div>
  );
}
