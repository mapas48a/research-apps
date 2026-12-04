"use client";

import { useEffect, useState, type FormEvent } from "react";
import { ArrowRight, Sparkles, X } from "lucide-react";
import { AdminPanel } from "@/components/AdminPanel";
import { Catalog } from "@/components/Catalog";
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
  const [source, setSource] = useState("fdroid");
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
    if (demo || source === "uptodown" || query.trim().length < 2) return;
    const controller = new AbortController();
    const timer = setTimeout(() => {
      setLoading(true);
      setError("");
      request(`/api/catalog?q=${encodeURIComponent(query)}&source=${source}`, {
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
  }, [query, demo, source]);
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
      <Sidebar view={view} setView={setView} setNotice={setNotice} />
      <main className="min-w-0" id="inicio">
        <Topbar setView={setView} setNotice={setNotice} />
        <div className="mx-auto max-w-[1440px] px-[18px] pt-5 pb-10 min-[700px]:px-9 min-[700px]:pt-[30px] min-[700px]:pb-[45px] min-[1050px]:px-10 min-[1050px]:pt-8 min-[1050px]:pb-[50px]">
          {" "}
          <div role="status">
            {driveNotice && (
              <p className="mb-4 rounded-[10px] border border-[#d8d3ee] bg-[#f3f1fc] px-[15px] py-3 text-sm leading-normal text-[#352b69]">
                {driveNotice}
              </p>
            )}
          </div>
          {(demo || backendDemo) && (
            <div className="mb-4 flex items-center justify-between gap-3 rounded-[10px] bg-[#fff4d9] px-[15px] py-3 text-xs leading-normal text-[#6c5426]">
              <span className="flex flex-wrap items-center gap-1.5">
                <Sparkles size={17} /> <strong>Estás en modo demo.</strong> Los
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
            <section className="mt-[30px] rounded-2xl border border-[#eeedf3] bg-white p-[26px]">
              <h2 className="mb-2 font-display text-[23px] font-semibold">Configura la administración</h2>
              <p className="my-[1em] leading-[1.6] text-[#807e8e]">
                Esta biblioteca aún no tiene una cuenta de administrador.
                Configúrala para comenzar o explora la demostración.
              </p>
              <button
                type="button"
                className="mt-[14px] inline-flex min-h-[46px] items-center gap-[22px] rounded-[9px] bg-[#7462c7] px-[18px] py-[14px] text-xs font-bold text-white"
                onClick={() => {
                  setView("admin");
                  setNotice("");
                }}
              >
                Ir a configuración inicial <ArrowRight size={17} />
              </button>
              <button
                type="button"
                className="inline-flex items-center gap-2 bg-transparent p-[10px] font-bold text-[#7060c8]"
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
            <>
              <Hero />
              <Catalog
                view={view}
                visible={visible}
                query={query}
                setQuery={setQuery}
                source={source}
                setSource={setSource}
                category={category}
                setCategory={setCategory}
                saved={saved}
                demo={demo}
                backendDemo={backendDemo}
                loading={loading}
                error={error}
                notice={notice}
                setNotice={setNotice}
                chooseDemo={chooseDemo}
                save={save}
              />
              <PublicDrive
                demo={demo}
                backendDemo={backendDemo}
                notice={notice}
                setNotice={setNotice}
              />
            </>
          )}
        </div>
        <footer className="flex justify-between px-5 pb-[100px] text-[11px] text-[#aaa6b4] min-[700px]:px-9 min-[700px]:pb-[30px]">
          © Apkoteca <span>Una biblioteca para curiosos.</span>
        </footer>
      </main>
      <MobileNav view={view} setView={setView} />
    </div>
  );
}
