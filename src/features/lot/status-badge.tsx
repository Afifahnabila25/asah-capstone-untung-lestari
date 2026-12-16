import { CheckCircle2 } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { infoStatus, normalStatus } from "./status";

/** Badge status lot: teks selalu ada, warna hanya penguat. */
export function StatusBadge({ status }: { status: string }) {
  const i = infoStatus(status);
  return (
    <Badge tone={i.nada}>
      {normalStatus(status) === "selesai" && <CheckCircle2 className="size-4" aria-hidden />}
      {i.label}
    </Badge>
  );
}
