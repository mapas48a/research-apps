import { Bookmark, ChevronRight, Star } from "lucide-react";
import { AppIcon } from "@/components/AppIcon";
import type { App } from "@/lib/client-catalog";

type Props = {
  app: App;
  saved: boolean;
  save: (app: App) => void;
  open: (app: App) => void;
  game?: boolean;
  shelf?: boolean;
};

export function AppCard({ app, saved, save, open, game = false, shelf = false }: Props) {
  return (
    <li className={`min-w-0 rounded-[20px] border border-[var(--line)] bg-[var(--surface)] p-4 transition-shadow hover:shadow-[0_10px_30px_var(--shadow)] min-[700px]:p-5 ${shelf ? "snap-start w-[76%] min-w-[76%] min-[540px]:w-[260px] min-[540px]:min-w-[260px]" : ""}`}>
      {game && app.graphicUrl ? (
        <button className="mb-3 block w-full overflow-hidden rounded-[14px] border-0 bg-[var(--surface-2)] p-0" onClick={() => open(app)} aria-label={`Ver detalles: ${app.name}`}>
          {/* eslint-disable-next-line @next/next/no-img-element -- catalog graphics are supplied by third-party sources */}
          <img src={app.graphicUrl} alt="" loading="lazy" referrerPolicy="no-referrer" className="aspect-[16/9] w-full object-cover" />
        </button>
      ) : (
        <div className="flex items-start justify-between gap-3">
          <button className="rounded-[18px] border-0 bg-transparent p-0" onClick={() => open(app)} aria-label={`Ver detalles: ${app.name}`}>
            <AppIcon app={app} size={game ? 88 : 80} />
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
      )}
      {game && app.graphicUrl && <div className="mb-2 flex justify-end"><button className={`grid h-[34px] w-[34px] place-items-center rounded-full border-0 ${saved ? "bg-[var(--accent-soft)] text-[var(--accent)]" : "bg-[var(--surface-2)] text-[var(--muted)]"}`} onClick={() => save(app)} aria-label={`${saved ? "Quitar de guardadas" : "Guardar"}: ${app.name}`} aria-pressed={saved}><Bookmark size={17} fill={saved ? "currentColor" : "none"} /></button></div>}
      <h3 className="mt-4 mb-[2px] font-display text-[17px] font-semibold [overflow-wrap:anywhere]">{app.name}</h3>
      <p className="m-0 text-[12px] text-[var(--muted)]">{app.developer}</p>
      {app.rating !== undefined && (
        <p className="mt-2 mb-0 inline-flex items-center gap-1 text-[12px] font-semibold text-[var(--ink)]" aria-label={`Calificación ${app.rating.toFixed(1)} de 5`}>
          <Star size={14} fill="currentColor" className="text-[var(--rating)]" aria-hidden="true" />
          <span>{app.rating.toFixed(1)}</span>
        </p>
      )}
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
