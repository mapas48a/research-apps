import { ArrowRight, ChevronDown } from "lucide-react";
import { categories } from "@/lib/client-catalog";
import { categoryIcons } from "@/components/categoryIcons";

type Props = { onCategory: (category: string) => void };

function goToCatalog() {
  document.getElementById("catalogo")?.scrollIntoView({ behavior: "smooth" });
}

export function Hero({ onCategory }: Props) {
  return (
    <section className="relative overflow-hidden rounded-[28px] bg-[image:var(--hero)] px-6 pt-14 pb-10 text-center min-[700px]:px-12 min-[700px]:pt-20 min-[700px]:pb-14">
      <p className="m-0 text-[15px] font-semibold text-[var(--accent)] min-[700px]:text-[17px]">
        Research Apps
      </p>
      <h1 className="mx-auto mt-3 mb-0 max-w-[820px] font-[Outfit,sans-serif] text-[clamp(40px,7.5vw,84px)] leading-[1.02] font-semibold tracking-[-0.035em] text-[var(--ink)]">
        Encuentra la app
        <br />
        <span className="bg-gradient-to-r from-[var(--accent)] to-[#d1699a] bg-clip-text text-transparent">
          que necesitas.
        </span>
      </h1>
      <p className="mx-auto mt-5 mb-0 max-w-[520px] text-[17px] leading-[1.45] text-[var(--muted)] min-[700px]:text-[21px]">
        Busca en varios catálogos de Android y guarda los APK en tu Google
        Drive.
      </p>
      <div className="mt-8 flex flex-wrap items-center justify-center gap-3">
        <button
          className="inline-flex min-h-[48px] items-center gap-2 rounded-full border-0 bg-[var(--accent)] px-6 text-[15px] font-semibold text-[var(--accent-ink)]"
          onClick={goToCatalog}
        >
          Explorar aplicaciones <ArrowRight size={18} />
        </button>
        <button
          className="inline-flex min-h-[48px] items-center gap-1 rounded-full border-0 bg-transparent px-4 text-[15px] font-semibold text-[var(--accent)]"
          onClick={goToCatalog}
        >
          Ver categorías <ChevronDown size={18} />
        </button>
      </div>
      <ul className="mx-auto mt-12 grid max-w-[860px] list-none grid-cols-3 gap-3 p-0 min-[700px]:grid-cols-6 min-[700px]:gap-4">
        {categories
          .filter((name) => name !== "Todas")
          .map((name) => {
            const Icon = categoryIcons[name];
            return (
              <li key={name}>
                <button
                  className="grid w-full justify-items-center gap-2 rounded-[20px] border border-[var(--line)] bg-[var(--glass)] px-2 py-4 text-[12px] font-semibold text-[var(--ink)] shadow-[0_8px_24px_var(--shadow)] backdrop-blur"
                  onClick={() => {
                    onCategory(name);
                    goToCatalog();
                  }}
                >
                  <Icon size={26} strokeWidth={1.75} className="text-[var(--accent)]" />
                  {name}
                </button>
              </li>
            );
          })}
      </ul>
    </section>
  );
}
