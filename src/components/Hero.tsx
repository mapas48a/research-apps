import { ArrowRight, ChevronDown } from "lucide-react";
import { categories } from "@/lib/client-catalog";
import { categoryIcons } from "@/components/categoryIcons";

type Props = { onCategory: (category: string) => void };

function goToCatalog() {
  document.getElementById("catalogo")?.scrollIntoView({ behavior: "smooth" });
}

export function Hero({ onCategory }: Props) {
  return (
    <section className="relative overflow-hidden rounded-[24px] border border-[var(--line)] bg-[image:var(--hero)] px-5 py-6 min-[700px]:px-8 min-[700px]:py-7">
      <p className="m-0 text-[13px] font-semibold text-[var(--accent)] min-[700px]:text-[14px]">
        Research Apps
      </p>
      <h1 className="mt-2 mb-0 max-w-[700px] font-display text-[clamp(30px,4vw,48px)] leading-[1.08] font-semibold tracking-[-0.035em] text-[var(--ink)]">
        Encuentra tu próxima app.
      </h1>
      <p className="mt-2 mb-0 max-w-[590px] text-[14px] leading-[1.5] text-[var(--muted)] min-[700px]:text-[16px]">
        Explora aplicaciones y juegos para hacer más con tu móvil.
      </p>
      <div className="mt-4 flex flex-wrap items-center gap-2">
        <button
          className="inline-flex min-h-[42px] items-center gap-2 rounded-full border-0 bg-[var(--accent)] px-5 text-[13px] font-semibold text-[var(--accent-ink)]"
          onClick={goToCatalog}
        >
          Explorar aplicaciones <ArrowRight size={18} />
        </button>
        <button
          className="inline-flex min-h-[42px] items-center gap-1 rounded-full border-0 bg-transparent px-3 text-[13px] font-semibold text-[var(--accent)]"
          onClick={goToCatalog}
        >
          Ver categorías <ChevronDown size={18} />
        </button>
      </div>
      <ul className="-mx-1 mt-4 flex list-none gap-2 overflow-x-auto p-1 [scrollbar-width:none]">
        {categories
          .filter((name) => name !== "Todas")
          .map((name) => {
            const Icon = categoryIcons[name];
            return (
              <li key={name}>
                <button
                  className="inline-flex min-h-[38px] shrink-0 items-center gap-1.5 rounded-full border border-[var(--line)] bg-[var(--surface)] px-3 text-[11px] font-semibold text-[var(--ink)]"
                  onClick={() => {
                    onCategory(name);
                    goToCatalog();
                  }}
                >
                  <Icon size={16} strokeWidth={1.75} className="text-[var(--accent)]" />
                  {name}
                </button>
              </li>
            );
          })}
      </ul>
    </section>
  );
}
