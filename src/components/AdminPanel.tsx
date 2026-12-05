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
    <section className="mx-auto mt-[30px] mb-[60px] max-w-[570px]">
      <div className="flex items-center gap-[7px] text-[10px] font-bold tracking-[1.1px] text-[var(--muted)]">
        <LockKeyhole size={16} /> Acceso privado
      </div>
      <h1 className="mt-[22px] mb-[14px] font-display text-[42px] leading-[1.08] font-semibold tracking-[-2px]">Administración</h1>
      <p className="m-0 text-[13px] leading-[1.6] text-[var(--muted)]">
        Configura y administra tu biblioteca desde un solo lugar.
      </p>
      {status?.authenticated ? (
        <div className="mt-[30px] rounded-[16px] border border-[var(--line)] bg-[var(--surface)] p-[26px]">
          <ShieldCheck size={30} />
          <h2 className="mb-[8px] font-display text-[23px] leading-[normal] font-semibold">Sesión iniciada</h2>
          <p className="my-[1em] leading-[1.6] text-[var(--muted)]">
            Ya tienes acceso a la administración.{" "}
            {status.driveConnected
              ? "Google Drive está conectado."
              : "Conecta Google Drive para guardar APK."}
          </p>
          <button
            className="inline-flex min-h-[46px] items-center justify-center gap-[22px] rounded-[9px] border-0 bg-[var(--accent)] px-[18px] py-[14px] text-[12px] font-bold text-[var(--accent-ink)]"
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
            className="mt-[24px] flex flex-col"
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
            <label className="mb-[8px] text-[12px] font-bold" htmlFor="apk-url">URL directa del APK de F-Droid</label>
            <input
              className="mb-[18px] min-h-[48px] rounded-[8px] border border-[var(--line)] bg-[var(--surface)] text-[var(--ink)] p-[12px] text-[16px]"
              id="apk-url"
              name="url"
              type="url"
              placeholder="https://f-droid.org/repo/…apk"
              required
            />
            <button className="inline-flex min-h-[46px] items-center justify-center gap-[22px] rounded-[9px] border-0 bg-[var(--accent)] px-[18px] py-[14px] text-[12px] font-bold text-[var(--accent-ink)]">Guardar APK en Drive</button>
          </form>
        </div>
      ) : (
        <div className="mt-[30px] rounded-[16px] border border-[var(--line)] bg-[var(--surface)] p-[26px]">
          <h2 className="mb-[8px] font-display text-[23px] leading-[normal] font-semibold">
            {status?.configured === false
              ? "Configura tu cuenta"
              : "Bienvenido de nuevo"}
          </h2>
          <p className="my-[1em] leading-[1.6] text-[var(--muted)]">
            {status?.configured === false
              ? "Crea la cuenta inicial de administración."
              : "Inicia sesión para acceder a la administración."}
          </p>
          {status === null && (
            <p className="my-[1em] rounded-[8px] bg-[var(--accent-soft)] p-[12px] text-[12px] leading-[1.6] text-[var(--muted)]">
              No se pudo comprobar el estado de configuración. Puedes intentar
              iniciar sesión.
            </p>
          )}
          <form
            className="mt-[24px] flex flex-col"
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
                <label className="mb-[8px] text-[12px] font-bold" htmlFor="setupToken">Token de configuración</label>
                <input
                  className="mb-[18px] min-h-[48px] rounded-[8px] border border-[var(--line)] bg-[var(--surface)] text-[var(--ink)] p-[12px] text-[16px]"
                  id="setupToken"
                  name="setupToken"
                  type="password"
                  autoComplete="off"
                  required
                  placeholder="Token de configuración"
                />
              </>
            )}
            <label className="mb-[8px] text-[12px] font-bold" htmlFor="username">Usuario</label>
            <input
              className="mb-[18px] min-h-[48px] rounded-[8px] border border-[var(--line)] bg-[var(--surface)] text-[var(--ink)] p-[12px] text-[16px]"
              id="username"
              name="username"
              autoComplete="username"
              required
              placeholder="Tu usuario"
            />
            <label className="mb-[8px] text-[12px] font-bold" htmlFor="password">Contraseña</label>
            <input
              className="mb-[18px] min-h-[48px] rounded-[8px] border border-[var(--line)] bg-[var(--surface)] text-[var(--ink)] p-[12px] text-[16px]"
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
            {status?.configured === false && (
              <>
                <label className="mb-[8px] text-[12px] font-bold" htmlFor="passwordConfirm">Repite la contraseña</label>
                <input
                  className="mb-[18px] min-h-[48px] rounded-[8px] border border-[var(--line)] bg-[var(--surface)] text-[var(--ink)] p-[12px] text-[16px]"
                  id="passwordConfirm"
                  name="passwordConfirm"
                  type="password"
                  autoComplete="new-password"
                  required
                  placeholder="Repite tu contraseña"
                />
              </>
            )}
            <button className="inline-flex min-h-[46px] items-center justify-center gap-[22px] rounded-[9px] border-0 bg-[var(--accent)] px-[18px] py-[14px] text-[12px] font-bold text-[var(--accent-ink)]" disabled={busy}>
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
        <p className="my-[1em] rounded-[8px] bg-[var(--accent-soft)] p-[12px] text-[12px] text-[var(--accent)]" role="status">
          {notice}
        </p>
      )}
    </section>
  );
}
