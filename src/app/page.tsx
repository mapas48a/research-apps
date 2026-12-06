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
  shelfCategories,
  type App,
  type Status,
  type View,
} from "@/lib/client-catalog";

const shelfRequests = new Map<string, Promise<App[]>>();

function loadShelf(category: string) {
  const cached = shelfRequests.get(category);
  if (cached) return cached;
  const pending = request(`/api/catalog?category=${encodeURIComponent(category)}`)
    .then((data) => parseApps(data).filter((app) => app.category === category))
    .catch(() => [] as App[]);
  shelfRequests.set(category, pending);
  return pending;
}

export default function Home() {
  const [view, setView] = useState<View>("catalog");
  const [query, setQuery] = useState("");
  const [category, setCategory] = useState("Todas");
  const [searchApps, setSearchApps] = useState<App[]>([]);
  const [shelves, setShelves] = useState<Record<string, App[]>>({});
  const [shelvesLoading, setShelvesLoading] = useState<Record<string, boolean>>(
    Object.fromEntries(shelfCategories.map((name) => [name, true])),
  );
  const [mainTab, setMainTab] = useState<"apps" | "games">("apps");
  const [demo, setDemo] = useState(false);
  const [backendDemo, setBackendDemo] = useState(false);
  const [loading, setLoading] = useState(false);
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
    if (demo) return;
    let active = true;
    shelfCategories.forEach((name) => {
      loadShelf(name).then((items) => {
        if (!active) return;
        setShelves((current) => ({ ...current, [name]: items }));
        setShelvesLoading((current) => ({ ...current, [name]: false }));
      });
    });
    return () => {
      active = false;
    };
  }, [demo]);
  useEffect(() => {
    const term = query.trim();
    if (demo || !term || term.length === 1) return;
    const controller = new AbortController();
    const timer = setTimeout(() => {
      setLoading(true);
      request(`/api/catalog?q=${encodeURIComponent(term)}`, {
        signal: controller.signal,
      })
        .then((data) => {
          setBackendDemo(
            typeof data === "object" &&
              data !== null &&
              "demo" in data &&
              data.demo === true,
          );
          setSearchApps(parseApps(data));
        })
        .catch(() => {
          if (!controller.signal.aborted) {
            setSearchApps([]);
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
  const currentShelves = demo
    ? Object.fromEntries(shelfCategories.map((name) => [name, demoApps.filter((app) => app.category === name)]))
    : shelves;
  const allShelfApps = shelfCategories.flatMap((name) => currentShelves[name] ?? []);
  const visible = (
    query.trim()
      ? demo
        ? demoApps.filter((app) =>
            `${app.name} ${app.developer} ${app.category}`
              .toLowerCase()
              .includes(query.toLowerCase()),
          )
        : searchApps
      : allShelfApps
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
            <div className="mb-4 flex items-center justify-between gap-3 rounded-[10px] bg-[var(--accent-soft)] px-[15px] py-3 text-xs leading-normal text-[var(--accent)]">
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
              <Hero onCategory={(next) => {
                setMainTab(next === "Juegos" ? "games" : "apps");
                setCategory(next);
              }} />
              <Catalog
                view={view}
                visible={visible}
                shelves={currentShelves}
                shelvesLoading={shelvesLoading}
                mainTab={mainTab}
                setMainTab={(tab) => {
                  setMainTab(tab);
                  setCategory("Todas");
                }}
                query={query}
                setQuery={(value) => {
                  setQuery(value);
                  if (value.trim().length < 2) setLoading(false);
                }}
                category={category}
                setCategory={setCategory}
                saved={saved}
                demo={demo}
                loading={loading}
                error=""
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
