import { useEffect, useState } from "react";
import {
  ArrowDownToLine,
  Bookmark,
  ChevronLeft,
  CloudUpload,
  HardDrive,
  Star,
  Tag,
} from "lucide-react";
import { AppIcon } from "@/components/AppIcon";
import { categoryIcons } from "@/components/categoryIcons";
import { request, type App } from "@/lib/client-catalog";

type Props = {
  app: App;
  saved: boolean;
  allowDownload: boolean;
  notice: string;
  save: (app: App) => void;
  setNotice: (notice: string) => void;
  close: () => void;
};

function formatDownloads(value: number) {
  return new Intl.NumberFormat("en", {
    notation: "compact",
    maximumFractionDigits: 1,
  }).format(value);
}

export function AppDetail({ app, saved, allowDownload, notice, save, setNotice, close }: Props) {
  const [bannerFailed, setBannerFailed] = useState(false);
  const CategoryIcon = categoryIcons[app.category];

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") close();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [close]);

  const facts = [
    { label: "Categoría", value: app.category, Icon: CategoryIcon },
    { label: "Versión", value: `v${app.version}`, Icon: Tag },
    { label: "Tamaño", value: app.size, Icon: HardDrive },
    ...(app.downloads !== undefined
      ? [{ label: "Descargas", value: formatDownloads(app.downloads), Icon: ArrowDownToLine }]
      : []),
  ];

  return (
    <article className="mx-auto max-w-[860px]" aria-labelledby="app-title">
      <button
        className="mb-4 inline-flex items-center gap-1 border-0 bg-transparent p-2 text-[13px] font-semibold text-[var(--accent)]"
        onClick={close}
      >
        <ChevronLeft size={18} /> Volver al catálogo
      </button>
      <div className="overflow-hidden rounded-[28px] border border-[var(--line)] bg-[var(--surface)]">
        <div className="relative h-[160px] min-[700px]:h-[220px]" style={{ backgroundColor: app.color }}>
          {app.graphicUrl && !bannerFailed && (
            // eslint-disable-next-line @next/next/no-img-element -- images come from third-party catalogs
            <img
              src={app.graphicUrl}
              alt=""
              referrerPolicy="no-referrer"
              className="h-full w-full object-cover"
              onError={() => setBannerFailed(true)}
            />
          )}
        </div>
        <div className="relative px-5 pb-8 min-[700px]:px-10">
          <div className="-mt-[48px] flex flex-wrap items-start gap-5 min-[700px]:-mt-[60px]">
            <div className="rounded-[30px] border-4 border-[var(--surface)] bg-[var(--surface)]">
              <AppIcon app={app} size={112} />
            </div>
            <div className="min-w-0 flex-1 pt-[56px] min-[700px]:pt-[68px]">
              <h1 id="app-title" className="m-0 font-display text-[28px] leading-[1.1] font-semibold tracking-[-0.5px] [overflow-wrap:anywhere] min-[700px]:text-[36px]">
                {app.name}
              </h1>
              <p className="mt-1 mb-0 text-[14px] text-[var(--muted)]">{app.developer}</p>
              {app.rating !== undefined && (
                <p className="mt-2 mb-0 inline-flex items-center gap-1 text-[13px] font-semibold text-[var(--ink)]" aria-label={`Calificación ${app.rating.toFixed(1)} de 5`}>
                  <Star size={15} fill="currentColor" className="text-[var(--rating)]" aria-hidden="true" />
                  <span>{app.rating.toFixed(1)}</span>
                </p>
              )}
            </div>
          </div>
          <div className="mt-6 flex flex-wrap items-center gap-3">
            {allowDownload && app.downloadUrl && (
              <a
                className="inline-flex min-h-[46px] items-center gap-2 rounded-full bg-[var(--accent)] px-6 text-[14px] font-bold text-[var(--accent-ink)] no-underline"
                href={app.downloadUrl}
              >
                <ArrowDownToLine size={18} /> Descargar APK
              </a>
            )}
            {allowDownload && app.downloadUrl && (
              <button
                className="inline-flex min-h-[46px] items-center gap-2 rounded-full border-0 bg-[var(--accent-soft)] px-5 text-[14px] font-bold text-[var(--accent)]"
                onClick={async () => {
                  setNotice("");
                  try {
                    await request("/api/drive/save", {
                      method: "POST",
                      headers: { "Content-Type": "application/json" },
                      body: JSON.stringify({ url: app.downloadUrl }),
                    });
                    setNotice(`${app.name} guardada en Google Drive.`);
                  } catch (err) {
                    setNotice(err instanceof Error ? err.message : "No se pudo guardar el APK.");
                  }
                }}
              >
                <CloudUpload size={18} /> Guardar en Drive
              </button>
            )}
            <button
              className={`inline-flex min-h-[46px] items-center gap-2 rounded-full border-0 px-5 text-[14px] font-bold ${saved ? "bg-[var(--accent-soft)] text-[var(--accent)]" : "bg-[var(--surface-2)] text-[var(--ink)]"}`}
              onClick={() => save(app)}
              aria-pressed={saved}
            >
              <Bookmark size={18} fill={saved ? "currentColor" : "none"} />
              {saved ? "Guardada" : "Guardar"}
            </button>
          </div>
          {notice && (
            <p className="mt-4 mb-0 rounded-[10px] bg-[var(--accent-soft)] p-3 text-[12px] text-[var(--accent)]" role="status">
              {notice}
            </p>
          )}
          <dl className={`mt-8 grid ${facts.length === 4 ? "grid-cols-2 min-[540px]:grid-cols-4" : "grid-cols-3"} divide-x divide-[var(--line)] rounded-[16px] border border-[var(--line)] bg-[var(--bg)] py-4`}>
            {facts.map(({ label, value, Icon }) => (
              <div key={label} className="grid min-w-0 justify-items-center gap-1 px-2 text-center">
                <dt className="text-[10px] font-bold tracking-[0.8px] text-[var(--muted)] uppercase">{label}</dt>
                <dd className="m-0 flex min-w-0 items-center gap-1 text-[14px] font-semibold">
                  {Icon && <Icon size={16} className="shrink-0 text-[var(--accent)]" />}
                  <span className="truncate">{value}</span>
                </dd>
              </div>
            ))}
          </dl>
          <h2 className="mt-8 mb-2 font-display text-[20px] font-semibold">Acerca de esta app</h2>
          <p className="m-0 text-[14px] leading-[1.7] text-[var(--muted)]">{app.description}</p>
        </div>
      </div>
    </article>
  );
}
