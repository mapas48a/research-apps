import { Bookmark, ChevronRight } from "lucide-react";
import { AppIcon } from "@/components/AppIcon";
import type { App } from "@/lib/client-catalog";

type Props = {
  app: App;
  saved: boolean;
  save: (app: App) => void;
  open: (app: App) => void;
};

export function AppCard({ app, saved, save, open }: Props) {
  return (
    <li className="min-w-0 rounded-[20px] border border-[var(--line)] bg-[var(--surface)] p-4 transition-shadow hover:shadow-[0_10px_30px_var(--shadow)] min-[700px]:p-5">
      <div className="flex items-start justify-between gap-3">
        <button
          className="rounded-[18px] border-0 bg-transparent p-0"
          onClick={() => open(app)}
          aria-label={`Ver detalles: ${app.name}`}
        >
          <AppIcon app={app} size={72} />
        </button>
        <button
          className={`grid h-[36px] w-[36px] place-items-center rounded-full border-0 ${saved ? "bg-[var(--accent-soft)] text-[var(--accent)]" : "bg-[var(--surface-2)] text-[var(--muted)]"}`}
          onClick={() => save(app)}
          aria-label={`${saved ? "Quitar de guardadas" : "Guardar"}: ${app.name}`}
          aria-pressed={saved}
        >
          <Bookmark size={18} fill={saved ? "currentColor" : "none"} />
        </button>
      </div>
      <h3 className="mt-4 mb-[2px] font-display text-[17px] font-semibold [overflow-wrap:anywhere]">{app.name}</h3>
      <p className="m-0 text-[12px] text-[var(--muted)]">{app.developer}</p>
      <p className="mt-3 mb-4 line-clamp-2 min-h-[36px] text-[12px] leading-[1.5] text-[var(--muted)]">{app.description}</p>
      <div className="flex items-center justify-between gap-2">
        <span className="truncate text-[11px] font-semibold text-[var(--accent)]">{app.category}</span>
        <button
          className="inline-flex shrink-0 items-center gap-1 rounded-full border-0 bg-[var(--accent-soft)] px-4 py-[7px] text-[12px] font-bold text-[var(--accent)]"
          onClick={() => open(app)}
        >
          Ver <ChevronRight size={14} />
        </button>
      </div>
    </li>
  );
}
