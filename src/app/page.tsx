"use client";

import { useCallback, useEffect, useState, type FormEvent } from "react";
import { ArrowRight, Info, X } from "lucide-react";
import { AdminPanel } from "@/components/AdminPanel";
import { AppDetail } from "@/components/AppDetail";
import { Catalog } from "@/components/Catalog";
import { useTheme } from "@/components/useTheme";
import { Hero } from "@/components/Hero";
import { MobileNav, Sidebar, Topbar } from "@/components/Navigation";
import { PublicDrive } from "@/components/PublicDrive";
import {
  demoApps,
  parseApps,
  request,
  type App,
  type Status,
  type View,
} from "@/lib/client-catalog";

export default function Home() {
  const [view, setView] = useState<View>("catalog");
  const [query, setQuery] = useState("");
  const [category, setCategory] = useState("Todas");
  const [apps, setApps] = useState<App[]>([]);
  const [demo, setDemo] = useState(false);
  const [backendDemo, setBackendDemo] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [status, setStatus] = useState<Status | null>(null);
  const [saved, setSaved] = useState<string[]>([]);
  const [notice, setNotice] = useState("");
  const [busy, setBusy] = useState(false);
  const [driveNotice, setDriveNotice] = useState("");
  const [selected, setSelected] = useState<App | null>(null);
  const { theme, toggle: toggleTheme } = useTheme();

  useEffect(() => {
    const url = new URL(window.location.href);
    const result = url.searchParams.get("drive");
    if (result !== "connected" && result !== "cancelled") return;

    queueMicrotask(() => {
      setDriveNotice(
        result === "connected"
          ? "Google Drive se conectó correctamente."
          : "Se canceló la conexión con Google Drive.",
      );
    });
    url.searchParams.delete("drive");
    window.history.replaceState(window.history.state, "", url);
  }, []);

  useEffect(() => {
    request("/api/admin/status")
      .then((data) => {
        if (
          typeof data === "object" &&
          data !== null &&
          "configured" in data &&
          typeof data.configured === "boolean" &&
          "authenticated" in data &&
          typeof data.authenticated === "boolean"
        )
          setStatus({
            configured: data.configured,
            authenticated: data.authenticated,
            driveConnected:
              "driveConnected" in data && data.driveConnected === true,
            demo: "demo" in data && data.demo === true,
          });
      })
      .catch(() => setStatus(null));
  }, []);
  useEffect(() => {
    if (demo || query.trim().length === 1) return;
    const controller = new AbortController();
    const timer = setTimeout(() => {
      setLoading(true);
      setError("");
      request(`/api/catalog?q=${encodeURIComponent(query.trim())}`, {
        signal: controller.signal,
      })
        .then((data) => {
          setBackendDemo(
            typeof data === "object" &&
              data !== null &&
              "demo" in data &&
              data.demo === true,
          );
          setApps(parseApps(data));
        })
        .catch((err: unknown) => {
          if (!controller.signal.aborted) {
            setApps([]);
            setError(
              err instanceof Error
                ? err.message
                : "No se pudo cargar el catálogo.",
            );
          }
        })
        .finally(() => {
          if (!controller.signal.aborted) setLoading(false);
        });
    }, 250);
    return () => {
      clearTimeout(timer);
      controller.abort();
    };
  }, [query, demo]);
  const visible = (
    demo
      ? demoApps.filter((app) =>
          `${app.name} ${app.developer} ${app.category}`
            .toLowerCase()
            .includes(query.toLowerCase()),
        )
      : apps
  ).filter(
    (app) =>
      (category === "Todas" || app.category === category) &&
      (view !== "saved" || saved.includes(app.id)),
  );
  const go = (next: View) => {
    setSelected(null);
    setView(next);
  };
  const openApp = (app: App) => {
    setNotice("");
    setSelected(app);
    window.scrollTo({ top: 0 });
  };
  const closeApp = useCallback(() => setSelected(null), []);
  const chooseDemo = () => {
    setDemo(true);
    setLoading(false);
    setError("");
    setSaved([]);
    setView("catalog");
  };
  async function save(app: App) {
    setNotice("");
    if (demo || backendDemo) {
      setSaved((current) =>
        current.includes(app.id)
          ? current.filter((id) => id !== app.id)
          : [...current, app.id],
      );
      setNotice("Guardado solo durante esta demostración.");
      return;
    }
    try {
      await Promise.resolve();
      setSaved((current) =>
        current.includes(app.id)
          ? current.filter((id) => id !== app.id)
          : [...current, app.id],
      );
      setNotice("Lista guardada solo durante esta sesión.");
    } catch (err) {
      setNotice(
        err instanceof Error
          ? err.message
          : "No se pudo guardar la aplicación.",
      );
    }
  }
  async function auth(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setBusy(true);
    setNotice("");
    const form = new FormData(event.currentTarget);
    const setup = status?.configured === false;
    if (setup && form.get("password") !== form.get("passwordConfirm")) {
      setNotice("Las contraseñas no coinciden.");
      setBusy(false);
      return;
    }
    try {
      await request(setup ? "/api/admin/setup" : "/api/admin/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(
          setup
            ? {
                setupToken: form.get("setupToken"),
                username: form.get("username"),
                password: form.get("password"),
              }
            : {
                username: form.get("username"),
                password: form.get("password"),
              },
        ),
      });
      setStatus({
        configured: true,
        authenticated: !setup,
        driveConnected: false,
        demo: false,
      });
      setNotice(
        setup
          ? "Administración configurada. Inicia sesión para continuar."
          : "Sesión iniciada.",
      );
      if (!setup) {
        const current = (await request("/api/admin/status")) as Status;
        setStatus(current);
        if (!current.driveConnected) {
          setNotice("Redirigiendo a Google para conectar Drive…");
          const data = await request("/api/drive/connect", { method: "POST" });
          if (
            typeof data === "object" &&
            data !== null &&
            "url" in data &&
            typeof data.url === "string"
          )
            window.location.assign(data.url);
          else throw new Error("No se recibió la dirección de conexión.");
        }
      }
    } catch (err) {
      setNotice(
        err instanceof Error ? err.message : "No se pudo iniciar sesión.",
      );
    } finally {
      setBusy(false);
    }
  }
  return (
    <div className="min-h-dvh min-[1050px]:grid min-[1050px]:grid-cols-[220px_minmax(0,1fr)]">
      <Sidebar view={view} setView={go} setNotice={setNotice} />
      <main className="min-w-0" id="inicio">
        <Topbar theme={theme} toggleTheme={toggleTheme} setView={go} setNotice={setNotice} />
        <div className="mx-auto max-w-[1440px] px-[18px] pt-5 pb-10 min-[700px]:px-9 min-[700px]:pt-[30px] min-[700px]:pb-[45px] min-[1050px]:px-10 min-[1050px]:pt-8 min-[1050px]:pb-[50px]">
          {" "}
          <div role="status">
            {driveNotice && (
              <p className="mb-4 rounded-[10px] border border-[var(--line)] bg-[var(--accent-soft)] px-[15px] py-3 text-sm leading-normal text-[var(--accent)]">
                {driveNotice}
              </p>
            )}
          </div>
          {(demo || backendDemo) && (
            <div className="mb-4 flex items-center justify-between gap-3 rounded-[10px] bg-[#fff4d9] px-[15px] py-3 text-xs leading-normal text-[#6c5426] dark:bg-[#3a3016] dark:text-[#f1d98f]">
              <span className="flex flex-wrap items-center gap-1.5">
                <Info size={17} /> <strong>Estás en modo demo.</strong> Los
                datos son de demostración; no representan operaciones reales.
              </span>
              {demo && (
                <button
                  className="bg-transparent p-2 text-inherit"
                  onClick={() => {
                    setDemo(false);
                    setSaved([]);
                  }}
                >
                  <X size={17} />
                  <span className="sr-only">Salir del modo demo</span>
                </button>
              )}
            </div>
          )}
          {status?.configured === false && view !== "admin" && !demo && (
            <section className="mt-[30px] mb-6 rounded-2xl border border-[var(--line)] bg-[var(--surface)] p-[26px]">
              <h2 className="mb-2 font-display text-[23px] font-semibold">Configura la administración</h2>
              <p className="my-[1em] leading-[1.6] text-[var(--muted)]">
                Esta biblioteca aún no tiene una cuenta de administrador.
                Configúrala para comenzar o explora la demostración.
              </p>
              <button
                type="button"
                className="mt-[14px] inline-flex min-h-[46px] items-center gap-[22px] rounded-[9px] bg-[var(--accent)] px-[18px] py-[14px] text-xs font-bold text-[var(--accent-ink)]"
                onClick={() => {
                  setView("admin");
                  setNotice("");
                }}
              >
                Ir a configuración inicial <ArrowRight size={17} />
              </button>
              <button
                type="button"
                className="inline-flex items-center gap-2 bg-transparent p-[10px] font-bold text-[var(--accent)]"
                onClick={chooseDemo}
              >
                Explorar el modo demo <ArrowRight size={16} />
              </button>
            </section>
          )}
          {view === "admin" ? (
            <AdminPanel
              status={status}
              busy={busy}
              notice={notice}
              setNotice={setNotice}
              auth={auth}
            />
          ) : (
            selected ? (
            <AppDetail
              app={selected}
              saved={saved.includes(selected.id)}
              allowDownload={!demo && !backendDemo}
              notice={notice}
              save={save}
              setNotice={setNotice}
              close={closeApp}
            />
          ) : (
            <>
              <Hero onCategory={setCategory} />
              <Catalog
                view={view}
                visible={visible}
                query={query}
                setQuery={setQuery}
                category={category}
                setCategory={setCategory}
                saved={saved}
                demo={demo}
                loading={loading}
                error={error}
                notice={notice}
                chooseDemo={chooseDemo}
                save={save}
                open={openApp}
              />
              <PublicDrive />
            </>
          ))}
        </div>
        <footer className="flex justify-between px-5 pb-[100px] text-[11px] text-[var(--muted)] min-[700px]:px-9 min-[700px]:pb-[30px]">
          © Research Apps
        </footer>
      </main>
      <MobileNav view={view} setView={go} />
    </div>
  );
}
