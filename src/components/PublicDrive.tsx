import { ShieldCheck, Sparkles } from "lucide-react";
import { request } from "@/lib/client-catalog";

type Props = {
  demo: boolean;
  backendDemo: boolean;
  notice: string;
  setNotice: (notice: string) => void;
};

export function PublicDrive({ demo, backendDemo, notice, setNotice }: Props) {
  return (
    <>
      <section className="auth-box">
        <h2>Guardar un APK en Drive</h2>
        <p>
          Introduce una URL directa de un APK de f-droid.org/repo. No necesitas
          iniciar sesión.
        </p>
        <form
          action="/api/drive/save"
          method="post"
          onSubmit={async (event) => {
            event.preventDefault();
            const form = new FormData(event.currentTarget);
            if (demo || backendDemo) {
              setNotice("Modo demo: no se ha subido ningún archivo.");
              return;
            }
            try {
              const data = await request("/api/drive/save", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ url: form.get("url") }),
              });
              setNotice(
                typeof data === "object" &&
                  data !== null &&
                  "demo" in data &&
                  data.demo === true
                  ? "Modo demo: no se ha subido ningún archivo."
                  : "APK guardado en Drive.",
              );
            } catch (err) {
              setNotice(
                err instanceof Error
                  ? err.message
                  : "No se pudo guardar el APK.",
              );
            }
          }}
        >
          <label htmlFor="public-apk-url">URL directa del APK de F-Droid</label>
          <input
            id="public-apk-url"
            name="url"
            type="url"
            placeholder="https://f-droid.org/repo/…apk"
            required
          />
          <button className="primary-button">Guardar APK en Drive</button>
        </form>
        {notice && (
          <p className="notice" role="status">
            {notice}
          </p>
        )}
      </section>
      <section className="bottom-note">
        <div className="bottom-icon">
          <ShieldCheck size={24} />
        </div>
        <div>
          <strong>Un espacio pensado para ti</strong>
          <p>
            El navegador no puede detectar qué aplicaciones tienes instaladas en
            Android.
          </p>
        </div>
        <span>
          Hecho para descubrir <Sparkles size={16} />
        </span>
      </section>
    </>
  );
}
