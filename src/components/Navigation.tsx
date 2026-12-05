import {
  Bookmark,
  ChevronRight,
  Compass,
  LockKeyhole,
  Moon,
  Settings2,
  Sun,
} from "lucide-react";
import type { Theme } from "@/components/useTheme";
import type { View } from "@/lib/client-catalog";

type Props = {
  view: View;
  setView: (view: View) => void;
  setNotice: (notice: string) => void;
};

const navButton = (active: boolean) =>
  `flex items-center gap-[12px] rounded-[9px] border-0 p-[13px] text-left text-[12px] font-semibold ${active ? "bg-[var(--accent-soft)] text-[var(--accent)]" : "bg-transparent text-[var(--muted)]"}`;

export function Sidebar({ view, setView, setNotice }: Props) {
  return (
    <aside className="hidden min-[1050px]:sticky min-[1050px]:top-0 min-[1050px]:flex min-[1050px]:h-screen min-[1050px]:self-start min-[1050px]:flex-col min-[1050px]:overflow-y-auto min-[1050px]:border-r min-[1050px]:border-[var(--line)] min-[1050px]:bg-[var(--surface)] min-[1050px]:px-[18px] min-[1050px]:py-[29px]">
      <a className="px-[8px] font-[Outfit,sans-serif] text-[24px] font-bold tracking-[-1px]" href="#inicio" onClick={() => setView("catalog")}>
        Research Apps
      </a>
      <div className="mx-[12px] mt-[58px] mb-[14px] text-[10px] font-bold text-[var(--muted)]">Tu espacio</div>
      <nav className="grid gap-[5px]" aria-label="Navegación principal">
        <button className={navButton(view === "catalog")} onClick={() => setView("catalog")}>
          <Compass size={19} /> Explorar
        </button>
        <button className={navButton(view === "saved")} onClick={() => setView("saved")}>
          <Bookmark size={19} /> Guardadas
        </button>
        <button
          className={navButton(view === "admin")}
          onClick={() => {
            setView("admin");
            setNotice("");
          }}
        >
          <Settings2 size={19} /> Administración
        </button>
      </nav>
      <span className="mt-auto block border-t border-[var(--line)] px-[9px] pt-[20px] text-[10px] text-[var(--muted)]">
        Hecho para Android
      </span>
    </aside>
  );
}

export function Topbar({
  theme,
  toggleTheme,
  setView,
  setNotice,
}: Pick<Props, "setView" | "setNotice"> & { theme: Theme; toggleTheme: () => void }) {
  return (
    <header className="flex h-[74px] items-center justify-between border-b border-[var(--line)] bg-[var(--surface)] px-[22px] min-[1050px]:px-[36px]">
      <div className="font-[Outfit,sans-serif] text-[23px] font-bold tracking-[-1px] min-[1050px]:hidden">
        Research Apps
      </div>
      <div className="hidden text-[12px] text-[var(--muted)] min-[1050px]:block">
        Catálogo Android con Google Drive
      </div>
      <div className="flex items-center gap-2">
        <button
          className="grid h-[40px] w-[40px] place-items-center rounded-full border-0 bg-[var(--surface-2)] text-[var(--ink)]"
          onClick={toggleTheme}
          aria-label={theme === "dark" ? "Activar modo claro" : "Activar modo oscuro"}
        >
          {theme === "dark" ? <Sun size={18} /> : <Moon size={18} />}
        </button>
        <button
          className="flex items-center gap-[9px] border-0 bg-transparent text-[12px] text-[var(--muted)]"
          onClick={() => {
            setView("admin");
            setNotice("");
          }}
        >
          <span className="grid h-[36px] w-[36px] place-items-center rounded-full bg-[var(--accent-soft)] text-[var(--accent)]">
            <LockKeyhole size={15} />
          </span>
          <span className="hidden min-[700px]:block">Administración</span>
          <ChevronRight className="hidden min-[700px]:block" size={16} />
        </button>
      </div>
    </header>
  );
}

export function MobileNav({ view, setView }: Pick<Props, "view" | "setView">) {
  const item = (active: boolean) =>
    `grid min-h-[49px] min-w-[80px] justify-items-center gap-[4px] border-0 bg-transparent p-[5px] text-[10px] ${active ? "text-[var(--accent)]" : "text-[var(--muted)]"}`;
  return (
    <nav className="fixed inset-x-0 bottom-0 z-[5] flex justify-around border-t border-[var(--line)] bg-[var(--surface)] pt-[7px] pb-[max(7px,env(safe-area-inset-bottom))] min-[700px]:hidden" aria-label="Navegación móvil">
      <button className={item(view === "catalog")} onClick={() => setView("catalog")}>
        <Compass size={20} />
        Explorar
      </button>
      <button className={item(view === "saved")} onClick={() => setView("saved")}>
        <Bookmark size={20} />
        Guardadas
      </button>
      <button className={item(view === "admin")} onClick={() => setView("admin")}>
        <Settings2 size={20} />
        Administrar
      </button>
    </nav>
  );
}
