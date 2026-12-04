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
    <li className="app-card" key={app.id}>
      <div className="card-top">
        <div className="app-icon" style={{ backgroundColor: app.color }}>
          {app.icon}
        </div>
        <button
          className={`save-button ${saved ? "is-saved" : ""}`}
          onClick={() => save(app)}
          aria-label={`${saved ? "Quitar de guardadas" : "Guardar"}: ${app.name}`}
          aria-pressed={saved}
        >
          <Bookmark size={19} fill={saved ? "currentColor" : "none"} />
        </button>
      </div>
      <div className="app-title">
        <div>
          <h3>{app.name}</h3>
          <p>{app.developer}</p>
        </div>
      </div>
      <p className="app-description">{app.description}</p>
      <div className="card-footer">
        <span>{app.category}</span>
        <span>
          v{app.version} <i /> {app.size}
        </span>
      </div>
      {allowDownload && app.downloadUrl && (
        <>
          <a className="download" href={app.downloadUrl}>
            <ArrowDownToLine size={16} /> Descargar APK
          </a>
          <button
            className="download"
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
