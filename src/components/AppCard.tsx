import { useState } from "react";
import { ArrowDownToLine, Bookmark } from "lucide-react";
import { request, type App } from "@/lib/client-catalog";

type Props = {
  app: App;
  saved: boolean;
  allowDownload: boolean;
  save: (app: App) => void;
  setNotice: (notice: string) => void;
};

export function AppCard({ app, saved, allowDownload, save, setNotice }: Props) {
  const [imageFailed, setImageFailed] = useState(false);
  const banner = app.graphicUrl && !imageFailed ? app.graphicUrl : undefined;
  return (
    <li className="min-w-0 overflow-hidden rounded-[13px] border border-[#eeedf2] bg-white" key={app.id}>
      <div className="relative h-[110px] w-full overflow-hidden" style={{ backgroundColor: app.color }}>
        {banner ? (
          // eslint-disable-next-line @next/next/no-img-element -- images come from third-party catalogs
          <img src={banner} alt="" loading="lazy" referrerPolicy="no-referrer" className="h-full w-full object-cover" onError={() => setImageFailed(true)} />
        ) : app.iconUrl && !imageFailed ? (
          <>
            {/* eslint-disable-next-line @next/next/no-img-element -- images come from third-party catalogs */}
            <img src={app.iconUrl} alt="" aria-hidden="true" loading="lazy" referrerPolicy="no-referrer" className="absolute inset-0 h-full w-full scale-125 object-cover opacity-60 blur-xl" />
            {/* eslint-disable-next-line @next/next/no-img-element -- images come from third-party catalogs */}
            <img src={app.iconUrl} alt="" width={64} height={64} loading="lazy" referrerPolicy="no-referrer" className="absolute top-1/2 left-1/2 h-16 w-16 -translate-x-1/2 -translate-y-1/2 rounded-[16px] object-cover shadow-md" onError={() => setImageFailed(true)} />
          </>
        ) : (
          <div className="grid h-full w-full place-items-center font-[Outfit,sans-serif] text-[38px] font-bold text-[#514568]">{app.icon}</div>
        )}
        <button
          className={`absolute top-3 right-3 grid h-[34px] w-[34px] place-items-center rounded-[9px] border-0 shadow-sm ${saved ? "bg-[#f0edfa] text-[#7563c6]" : "bg-white/90 text-[#8d89a0]"}`}
          onClick={() => save(app)}
          aria-label={`${saved ? "Quitar de guardadas" : "Guardar"}: ${app.name}`}
          aria-pressed={saved}
        >
          <Bookmark size={19} fill={saved ? "currentColor" : "none"} />
        </button>
      </div>
      <div className="p-4 min-[700px]:p-5">
      <div>
        <div>
          <h3 className="mb-[3px] font-[Outfit,sans-serif] text-[16px] font-semibold [overflow-wrap:anywhere]">{app.name}</h3>
          <p className="m-0 text-[11px] text-[#a19eab]">{app.developer}</p>
        </div>
      </div>
      <p className="mt-[14px] mb-4 min-h-[33px] text-[11px] leading-[1.5] text-[#898695]">{app.description}</p>
      <div className="flex flex-wrap justify-between gap-2 border-t border-[#f1eff4] pt-[13px] text-[10px] text-[#a6a2af]">
        <span className="font-bold text-[#7966c4]">{app.category}</span>
        <span>
          v{app.version} <i className="mx-[3px] inline-block h-[3px] w-[3px] rounded-full bg-[#c5c1ca] align-middle" /> {app.size}
        </span>
      </div>
      {allowDownload && app.downloadUrl && (
        <>
          <a className="mt-[15px] flex items-center gap-[7px] text-[11px] font-bold text-[#6f5cc2] [@media(pointer:coarse)]:min-h-11 [@media(pointer:coarse)]:min-w-11" href={app.downloadUrl}>
            <ArrowDownToLine size={16} /> Descargar APK
          </a>
          <button
            className="mt-[15px] flex items-center gap-[7px] text-[11px] font-bold text-[#6f5cc2] [@media(pointer:coarse)]:min-h-11 [@media(pointer:coarse)]:min-w-11"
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
                setNotice(
                  err instanceof Error
                    ? err.message
                    : "No se pudo guardar el APK.",
                );
              }
            }}
          >
            Guardar en Drive
          </button>
        </>
      )}
      </div>
    </li>
  );
}
