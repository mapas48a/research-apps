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
  return (
    <li className="min-w-0 rounded-[13px] border border-[#eeedf2] bg-white p-4 min-[700px]:p-5" key={app.id}>
      <div className="flex items-start justify-between">
        <div className="grid h-[51px] w-[51px] place-items-center rounded-[15px] font-[Outfit,sans-serif] text-[25px] font-bold text-[#514568]" style={{ backgroundColor: app.color }}>
          {app.icon}
        </div>
        <button
          className={`grid h-[34px] w-[34px] place-items-center rounded-[9px] border-0 ${saved ? "bg-[#f0edfa] text-[#7563c6]" : "bg-[#faf9fc] text-[#aaa6b5]"}`}
          onClick={() => save(app)}
          aria-label={`${saved ? "Quitar de guardadas" : "Guardar"}: ${app.name}`}
          aria-pressed={saved}
        >
          <Bookmark size={19} fill={saved ? "currentColor" : "none"} />
        </button>
      </div>
      <div>
        <div>
          <h3 className="mt-4 mb-[3px] font-[Outfit,sans-serif] text-[16px] font-semibold [overflow-wrap:anywhere]">{app.name}</h3>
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
    </li>
  );
}
