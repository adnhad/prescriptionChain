import { Card } from "./ui/card";
import { StatusBadge } from "./StatusBadge";
import { Calendar, User, FileText } from "lucide-react";

interface PrescriptionCardProps {
  id: string;
  date: string;
  patient?: string;
  doctor?: string;
  status: "active" | "used" | "expired";
  onClick?: () => void;
}

export function PrescriptionCard({
  id,
  date,
  patient,
  doctor,
  status,
  onClick,
}: PrescriptionCardProps) {
  const clickable = Boolean(onClick);

  return (
    <Card
      className={`p-4 hover:shadow-md transition-shadow border border-gray-200 ${
        clickable ? "cursor-pointer" : ""
      }`}
      onClick={onClick}
    >
      <div className="flex items-start justify-between mb-3">
        <div className="flex items-center gap-2 text-sm text-muted-foreground">
          <FileText className="size-4" />
          <span className="font-mono">{id}</span>
        </div>
        <StatusBadge status={status} />
      </div>
      
      <div className="space-y-2">
        <div className="flex items-center gap-2 text-sm">
          <Calendar className="size-4 text-muted-foreground" />
          <span>{date}</span>
        </div>
        
        {patient && (
          <div className="flex items-center gap-2 text-sm">
            <User className="size-4 text-muted-foreground" />
            <span>Patient: {patient}</span>
          </div>
        )}
        
        {doctor && (
          <div className="flex items-center gap-2 text-sm">
            <User className="size-4 text-muted-foreground" />
            <span>{doctor}</span>
          </div>
        )}
      </div>
    </Card>
  );
}
