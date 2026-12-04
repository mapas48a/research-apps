import { ArrowRight, LockKeyhole, ShieldCheck } from "lucide-react";
import type { FormEvent } from "react";
import { request, type Status } from "@/lib/client-catalog";

type Props = {
  status: Status | null;
  busy: boolean;
  notice: string;
  setNotice: (notice: string) => void;
  auth: (event: FormEvent<HTMLFormElement>) => void;
};

export function AdminPanel({ status, busy, notice, setNotice, auth }: Props) {
  return (
    <section className="admin-panel">
      <div className="section-kicker">
        <LockKeyhole size={16} /> Acceso privado
      </div>
      <h1>Administración</h1>
      <p className="intro">
        Configura y administra tu biblioteca desde un solo lugar.
      </p>
      {status?.authenticated ? (
        <div className="auth-box">
          <ShieldCheck size={30} />
          <h2>Sesión iniciada</h2>
          <p>
            Ya tienes acceso a la administración.{" "}
            {status.driveConnected
              ? "Google Drive está conectado."
              : "Conecta Google Drive para guardar APK."}
          </p>
          <button
            className="primary-button"
            onClick={async () => {
              try {
                const data = await request("/api/drive/connect", {
                  method: "POST",
                });
                if (
                  typeof data === "object" &&
                  data !== null &&
                  "url" in data &&
                  typeof data.url === "string"
                )
                  window.location.assign(data.url);
                else throw new Error("No se recibió la dirección de conexión.");
              } catch (err) {
                setNotice(
                  err instanceof Error
                    ? err.message
                    : "No se pudo conectar Google Drive.",
                );
              }
            }}
          >
            Conectar Google Drive <ArrowRight size={17} />
          </button>
          <form
            action="/api/drive/save"
            method="post"
            onSubmit={async (event) => {
              event.preventDefault();
              const form = new FormData(event.currentTarget);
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
            <label htmlFor="apk-url">URL directa del APK de F-Droid</label>
            <input
              id="apk-url"
              name="url"
              type="url"
              placeholder="https://f-droid.org/repo/…apk"
              required
            />
            <button className="primary-button">Guardar APK en Drive</button>
          </form>
        </div>
      ) : (
        <div className="auth-box">
          <h2>
            {status?.configured === false
              ? "Configura tu cuenta"
              : "Bienvenido de nuevo"}
          </h2>
          <p>
            {status?.configured === false
              ? "Crea la cuenta inicial de administración."
              : "Inicia sesión para acceder a la administración."}
          </p>
          {status === null && (
            <p className="warning">
              No se pudo comprobar el estado de configuración. Puedes intentar
              iniciar sesión.
            </p>
          )}
          <form
            action={
              status?.configured === false
                ? "/api/admin/setup"
                : "/api/admin/login"
            }
            method="post"
            onSubmit={auth}
          >
            {status?.configured === false && (
              <>
                <label htmlFor="setupToken">Token de configuración</label>
                <input
                  id="setupToken"
                  name="setupToken"
                  type="password"
                  autoComplete="off"
                  required
                  placeholder="Token de configuración"
                />
              </>
            )}
            <label htmlFor="username">Usuario</label>
            <input
              id="username"
              name="username"
              autoComplete="username"
              required
              placeholder="Tu usuario"
            />
            <label htmlFor="password">Contraseña</label>
            <input
              id="password"
              name="password"
              type="password"
              autoComplete={
                status?.configured === false
                  ? "new-password"
                  : "current-password"
              }
              required
              placeholder="Tu contraseña"
            />
            <button className="primary-button" disabled={busy}>
              {busy
                ? "Un momento…"
                : status?.configured === false
                  ? "Crear cuenta"
                  : "Iniciar sesión"}
              <ArrowRight size={17} />
            </button>
          </form>
        </div>
      )}
      {notice && (
        <p className="notice" role="status">
          {notice}
        </p>
      )}
    </section>
  );
}
