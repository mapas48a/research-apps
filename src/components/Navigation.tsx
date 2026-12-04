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
    <aside className="hidden min-[1050px]:flex min-[1050px]:min-h-screen min-[1050px]:flex-col min-[1050px]:border-r min-[1050px]:border-[var(--line)] min-[1050px]:bg-white min-[1050px]:px-[18px] min-[1050px]:py-[29px]">
      <a className="flex items-center gap-[10px] px-[8px] font-[Outfit,sans-serif] text-[24px] font-bold tracking-[-1px]" href="#inicio" onClick={() => setView("catalog")}>
        <span className="grid h-[37px] w-[37px] place-items-center rounded-[12px] bg-[#7461c9] text-white">
          <Layers3 size={22} />
        </span>
        <span>
          apkoteca<small className="mt-[3px] block font-[DM_Sans,sans-serif] text-[9px] font-normal tracking-[0] text-[#aaa6b3]">Un mundo por descubrir</small>
        </span>
      </a>
      <div className="mx-[12px] mt-[58px] mb-[14px] text-[10px] font-bold text-[#b4b0bd]">Tu espacio</div>
      <nav className="grid gap-[5px]" aria-label="Navegación principal">
        <button
          className={`flex items-center gap-[12px] rounded-[9px] border-0 p-[13px] text-left text-[12px] font-semibold ${view === "catalog" ? "bg-[#f0edf9] text-[#7462c7]" : "bg-transparent text-[#92909e]"}`}
          onClick={() => setView("catalog")}
        >
          <Compass size={19} /> Explorar
        </button>
        <button
          className={`flex items-center gap-[12px] rounded-[9px] border-0 p-[13px] text-left text-[12px] font-semibold ${view === "saved" ? "bg-[#f0edf9] text-[#7462c7]" : "bg-transparent text-[#92909e]"}`}
          onClick={() => setView("saved")}
        >
          <Bookmark size={19} /> Guardadas
        </button>
        <button
          className={`flex items-center gap-[12px] rounded-[9px] border-0 p-[13px] text-left text-[12px] font-semibold ${view === "admin" ? "bg-[#f0edf9] text-[#7462c7]" : "bg-transparent text-[#92909e]"}`}
          onClick={() => {
            setView("admin");
            setNotice("");
          }}
        >
          <Settings2 size={19} /> Administración
        </button>
      </nav>
      <div className="mt-auto px-[9px] pt-[40px]">
        <div className="flex h-[105px] items-start justify-between rounded-[13px] bg-[#eeeaf9] p-[18px] text-[#8c7ac9]">
          <Sparkles size={23} />
          <span className="text-[11px] leading-[1.5]">
            Un poco de
            <br />
            <strong>todo para ti.</strong>
          </span>
        </div>
        <p className="my-[1em] text-[11px] leading-[1.6] text-[#a7a2b1]">
          Tu próxima app favorita
          <br />
          podría estar aquí.
        </p>
        <span className="mt-[40px] flex justify-between border-t border-[var(--line)] pt-[20px] text-[10px] text-[#b4afbd]">
          Hecho para Android <span className="text-[#a999df]">✳</span>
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
    <header className="flex h-[74px] items-center justify-between border-b border-[var(--line)] bg-white px-[22px] min-[1050px]:px-[36px]">
      <div className="flex items-center gap-[10px] font-[Outfit,sans-serif] text-[23px] font-bold tracking-[-1px] min-[1050px]:hidden">
        <span className="grid h-[37px] w-[37px] place-items-center rounded-[12px] bg-[#7461c9] text-white">
          <Layers3 size={20} />
        </span>
        <strong>apkoteca</strong>
      </div>
      <div className="hidden text-[12px] text-[#858291] min-[1050px]:block">
        <span className="mr-[8px] inline-block h-[7px] w-[7px] rounded-full bg-[#9ec99c]" /> Un espacio para descubrir
      </div>
      <button
        className="flex items-center gap-[9px] border-0 bg-transparent text-[12px] text-[#625f70]"
        onClick={() => {
          setView("admin");
          setNotice("");
        }}
      >
        <span className="grid h-[36px] w-[36px] place-items-center rounded-full bg-[#f3f1fa] text-[#7462bd]">
          <LockKeyhole size={15} />
        </span>
        <span className="hidden min-[700px]:block">Administración</span>
        <ChevronRight className="hidden min-[700px]:block" size={16} />
      </button>
    </header>
  );
}

export function MobileNav({ view, setView }: Pick<Props, "view" | "setView">) {
  return (
    <nav className="fixed inset-x-0 bottom-0 z-[5] flex justify-around border-t border-[var(--line)] bg-white pt-[7px] pb-[max(7px,env(safe-area-inset-bottom))] min-[700px]:hidden" aria-label="Navegación móvil">
      <button
        className={`grid min-h-[49px] min-w-[80px] justify-items-center gap-[4px] border-0 bg-transparent p-[5px] text-[10px] ${view === "catalog" ? "text-[#7462c7]" : "text-[#a29eac]"}`}
        onClick={() => setView("catalog")}
      >
        <Compass size={20} />
        Explorar
      </button>
      <button
        className={`grid min-h-[49px] min-w-[80px] justify-items-center gap-[4px] border-0 bg-transparent p-[5px] text-[10px] ${view === "saved" ? "text-[#7462c7]" : "text-[#a29eac]"}`}
        onClick={() => setView("saved")}
      >
        <Bookmark size={20} />
        Guardadas
      </button>
      <button
        className={`grid min-h-[49px] min-w-[80px] justify-items-center gap-[4px] border-0 bg-transparent p-[5px] text-[10px] ${view === "admin" ? "text-[#7462c7]" : "text-[#a29eac]"}`}
        onClick={() => setView("admin")}
      >
        <Settings2 size={20} />
        Administrar
      </button>
    </nav>
  );
}
