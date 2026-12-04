import {
  Bookmark,
  ChevronRight,
  Compass,
  Layers3,
  LockKeyhole,
  Settings2,
  Sparkles,
} from "lucide-react";
import type { View } from "@/lib/client-catalog";

type Props = {
  view: View;
  setView: (view: View) => void;
  setNotice: (notice: string) => void;
};

export function Sidebar({ view, setView, setNotice }: Props) {
  return (
    <aside className="sidebar">
      <a className="brand" href="#inicio" onClick={() => setView("catalog")}>
        <span className="brand-mark">
          <Layers3 size={22} />
        </span>
        <span>
          apkoteca<small>Un mundo por descubrir</small>
        </span>
      </a>
      <div className="side-label">Tu espacio</div>
      <nav className="side-nav" aria-label="Navegación principal">
        <button
          className={view === "catalog" ? "active" : ""}
          onClick={() => setView("catalog")}
        >
          <Compass size={19} /> Explorar
        </button>
        <button
          className={view === "saved" ? "active" : ""}
          onClick={() => setView("saved")}
        >
          <Bookmark size={19} /> Guardadas
        </button>
        <button
          className={view === "admin" ? "active" : ""}
          onClick={() => {
            setView("admin");
            setNotice("");
          }}
        >
          <Settings2 size={19} /> Administración
        </button>
      </nav>
      <div className="sidebar-bottom">
        <div className="side-illustration">
          <Sparkles size={23} />
          <span>
            Un poco de
            <br />
            <strong>todo para ti.</strong>
          </span>
        </div>
        <p>
          Tu próxima app favorita
          <br />
          podría estar aquí.
        </p>
        <span className="side-foot">
          Hecho para Android <span>✳</span>
        </span>
      </div>
    </aside>
  );
}

export function Topbar({
  setView,
  setNotice,
}: Pick<Props, "setView" | "setNotice">) {
  return (
    <header className="topbar">
      <div className="mobile-brand">
        <span className="brand-mark">
          <Layers3 size={20} />
        </span>
        <strong>apkoteca</strong>
      </div>
      <div className="top-note">
        <span className="status-dot" /> Un espacio para descubrir
      </div>
      <button
        className="admin-link"
        onClick={() => {
          setView("admin");
          setNotice("");
        }}
      >
        <span className="admin-avatar">
          <LockKeyhole size={15} />
        </span>
        <span>Administración</span>
        <ChevronRight size={16} />
      </button>
    </header>
  );
}

export function MobileNav({ view, setView }: Pick<Props, "view" | "setView">) {
  return (
    <nav className="mobile-nav" aria-label="Navegación móvil">
      <button
        className={view === "catalog" ? "active" : ""}
        onClick={() => setView("catalog")}
      >
        <Compass size={20} />
        Explorar
      </button>
      <button
        className={view === "saved" ? "active" : ""}
        onClick={() => setView("saved")}
      >
        <Bookmark size={20} />
        Guardadas
      </button>
      <button
        className={view === "admin" ? "active" : ""}
        onClick={() => setView("admin")}
      >
        <Settings2 size={20} />
        Administrar
      </button>
    </nav>
  );
}
