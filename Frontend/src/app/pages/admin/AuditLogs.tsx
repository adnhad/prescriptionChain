import { useEffect, useState } from "react";
import { CheckCircle, Clock, FileText, UserPlus, XCircle } from "lucide-react";

import { Card } from "../../components/ui/card";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "../../components/ui/table";
import { useAuth } from "../../context/AuthContext";
import { api } from "../../lib/api";

type AuditLog = Record<string, unknown>;

export function AuditLogs() {
  const { token } = useAuth();
  const [logs, setLogs] = useState<AuditLog[]>([]);

  useEffect(() => {
    if (!token) {
      return;
    }

    void api.auditLogs.list(token).then(setLogs).catch(console.error);
  }, [token]);

  const getActionIcon = (action: string) => {
    if (action.includes("active") || action.includes("created") || action.includes("registered")) {
      return <CheckCircle className="size-4 text-[#2ECC71]" />;
    }
    if (action.includes("suspended")) {
      return <XCircle className="size-4 text-[#E74C3C]" />;
    }
    return <UserPlus className="size-4 text-[#2A9D8F]" />;
  };

  return (
    <div className="p-8 max-w-7xl mx-auto">
      <div className="mb-8">
        <div className="flex items-center gap-2 mb-2">
          <FileText className="size-6 text-[#264653]" />
          <h1>Logs d'audit</h1>
        </div>
        <p className="text-muted-foreground">
          Trace complete des operations administratives et de prescription.
        </p>
      </div>

      <Card className="p-4 mb-6 bg-blue-50 border-blue-200">
        <div className="flex items-start gap-3">
          <Clock className="size-5 text-blue-600 mt-0.5 flex-shrink-0" />
          <div>
            <h4 className="text-blue-900 mb-1">Traçabilite blockchain</h4>
            <p className="text-sm text-blue-700">
              Tous les evenements ci-dessous proviennent directement des transactions Hyperledger
              Fabric du projet.
            </p>
          </div>
        </div>
      </Card>

      <Card className="p-6">
        <h3 className="mb-6">Historique des actions</h3>

        <div className="border rounded-lg overflow-hidden">
          <Table>
            <TableHeader>
              <TableRow className="bg-gray-50">
                <TableHead className="w-12"></TableHead>
                <TableHead>Action</TableHead>
                <TableHead>Acteur</TableHead>
                <TableHead>Cible</TableHead>
                <TableHead>Date</TableHead>
                <TableHead>Details</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {logs.map((log) => (
                <TableRow key={String(log.auditId)} className="hover:bg-gray-50">
                  <TableCell>{getActionIcon(String(log.action || ""))}</TableCell>
                  <TableCell>{String(log.action || "")}</TableCell>
                  <TableCell>{String(log.actorIdentity || "")}</TableCell>
                  <TableCell>{String(log.targetId || "")}</TableCell>
                  <TableCell className="text-sm text-muted-foreground">
                    {String(log.timestamp || "")}
                  </TableCell>
                  <TableCell className="text-sm text-muted-foreground max-w-md">
                    {String(log.details || "")}
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </div>
      </Card>
    </div>
  );
}
