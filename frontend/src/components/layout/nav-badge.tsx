import { Sparkles } from "lucide-react";
import type { NavItem } from "./nav-items";

/** Badge kecil di samping label menu, mis. "AI" untuk Rekomendasi. */
export function NavBadge({ badge }: { badge: NavItem["badge"] }) {
  if (badge !== "ai") return null;
  return (
    <span className="ml-auto inline-flex items-center gap-1 rounded-full bg-sim-tint px-2 py-0.5 text-xs font-bold text-sim">
      <Sparkles className="size-3" aria-hidden />
      AI
    </span>
  );
}
