import { Badge } from "./ui/badge";

type Status = "active" | "used" | "expired";

interface StatusBadgeProps {
  status: Status;
}

export function StatusBadge({ status }: StatusBadgeProps) {
  const statusConfig = {
    active: {
      label: "Actif",
      className: "bg-[#2A9D8F]/10 text-[#2A9D8F] border-[#2A9D8F]/20",
    },
    used: {
      label: "Utilise",
      className: "bg-gray-100 text-gray-600 border-gray-200",
    },
    expired: {
      label: "Expire",
      className: "bg-[#F39C12]/10 text-[#F39C12] border-[#F39C12]/20",
    },
  };

  const config = statusConfig[status];

  return (
    <Badge variant="outline" className={`${config.className} rounded-full px-3 py-1`}>
      {config.label}
    </Badge>
  );
}
