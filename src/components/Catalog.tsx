import { AppCard } from "@/components/AppCard";
import { CatalogSkeleton } from "@/components/CatalogSkeleton";
import { ArrowRight, ChevronRight, Search } from "lucide-react";
import { categoryIcons } from "@/components/categoryIcons";
import { categories, type App, type View } from "@/lib/client-catalog";

const SECTION_LIMIT = 4;

type Props = {
  view: View;
  visible: App[];
  query: string;
  setQuery: (value: string) => void;
  category: string;
  setCategory: (value: string) => void;
  saved: string[];
  demo: boolean;
  loading: boolean;
  error: string;
  notice: string;
  chooseDemo: () => void;
  save: (app: App) => void;
  open: (app: App) => void;
};

const panel = "mt-5 rounded-[20px] border border-[var(--line)] bg-[var(--surface)] p-8 text-center text-[var(--muted)]";
const linkButton = "inline-flex items-center gap-2 border-0 bg-transparent p-[10px] font-bold text-[var(--accent)]";

export function Catalog({
  view,
  visible,
  query,
  setQuery,
  category,
  setCategory,
  saved,
  demo,
  loading,
  error,
  notice,
  chooseDemo,
  save,
  open,
}: Props) {
  const grouped = view === "catalog" && category === "Todas" && query.trim() === "";
  const known = categories.filter((name) => name !== "Todas");
  const others = [...new Set(visible.map((app) => app.category))].filter((name) => !known.includes(name));
  const sections = [...known, ...others]
    .map((name) => ({ name, apps: visible.filter((app) => app.category === name) }))
    .filter((section) => section.apps.length > 0);

  const card = (app: App) => (
    <AppCard key={app.id} app={app} saved={saved.includes(app.id)} save={save} open={open} />
  );
  const grid = "mt-4 grid list-none grid-cols-1 gap-3 p-0 min-[500px]:grid-cols-2 min-[700px]:grid-cols-3 min-[700px]:gap-4 min-[1350px]:grid-cols-4";

  return (
    <section className="pt-[43px]" id="catalogo">
      <div className="min-[700px]:flex min-[700px]:items-end min-[700px]:justify-between">
        <div>
          <h2 className="mb-[7px] font-[Outfit,sans-serif] text-[27px] leading-[1.15] font-semibold tracking-[-0.8px]">
            {view === "saved" ? "Tus aplicaciones guardadas" : "Explora el catálogo"}
          </h2>
          <p className="m-0 text-[13px] leading-[1.6] text-[var(--muted)]">
            {view === "saved"
              ? "Todo lo que quieres tener a mano."
              : "Encuentra algo nuevo para hacer más con tu móvil."}
          </p>
        </div>
        <div className="hidden text-[11px] text-[var(--muted)] min-[700px]:block">{visible.length} aplicaciones</div>
      </div>
      <form
        className="mt-[25px] flex h-[58px] items-center gap-3 rounded-full border border-[var(--line)] bg-[var(--surface)] px-5 shadow-[0_8px_28px_var(--shadow)] focus-within:border-[var(--accent)]"
        action="/api/catalog"
        method="get"
        onSubmit={(event) => event.preventDefault()}
        role="search"
      >
        <Search size={22} className="shrink-0 text-[var(--accent)]" />
        <label className="sr-only" htmlFor="search">Buscar aplicaciones</label>
        <input
          className="min-w-0 flex-1 border-0 bg-transparent text-[16px] text-[var(--ink)] outline-none placeholder:text-[var(--muted)] focus-visible:outline-none min-[700px]:text-[17px]"
          id="search"
          name="q"
          type="search"
          placeholder="Buscar aplicaciones, juegos y herramientas"
          value={query}
          onChange={(event) => setQuery(event.target.value)}
        />
      </form>
      <div className="-mx-[18px] mt-[17px] flex gap-[7px] overflow-auto px-[18px] pb-[7px] [scrollbar-width:none] min-[700px]:mx-0 min-[700px]:px-0" aria-label="Filtrar por categoría">
        {categories.map((item) => {
          const Icon = categoryIcons[item];
          return (
            <button
              key={item}
              className={`inline-flex min-h-10 items-center gap-[7px] whitespace-nowrap rounded-full border px-[16px] py-[10px] text-[12px] font-semibold ${category === item ? "border-[var(--accent)] bg-[var(--accent)] text-[var(--accent-ink)]" : "border-[var(--line)] bg-[var(--surface)] text-[var(--muted)]"}`}
              aria-pressed={category === item}
              onClick={() => setCategory(item)}
            >
              {Icon && <Icon size={15} />}
              {item}
            </button>
          );
        })}
      </div>
      {notice && (
        <p className="my-[1em] rounded-lg bg-[var(--accent-soft)] p-3 text-[12px] text-[var(--accent)]" role="status">
          {notice}
        </p>
      )}
      {!demo && query.trim().length === 1 ? (
        <div className={panel}>Escribe al menos dos caracteres para buscar aplicaciones.</div>
      ) : loading ? (
        <CatalogSkeleton />
      ) : error ? (
        <div className={panel}>
          <h3 className="my-[1em] font-[Outfit,sans-serif] text-[18px] font-semibold text-[var(--ink)]">No pudimos cargar el catálogo</h3>
          <p className="my-[1em]">{error}</p>
          <button className={linkButton} onClick={chooseDemo}>
            Explorar el modo demo <ArrowRight size={16} />
          </button>
        </div>
      ) : visible.length === 0 ? (
        <div className={panel}>
          <h3 className="my-[1em] font-[Outfit,sans-serif] text-[18px] font-semibold text-[var(--ink)]">No hay aplicaciones aquí todavía</h3>
          <p className="my-[1em]">
            {view === "saved" ? "Guarda alguna aplicación para encontrarla aquí." : "Prueba otra búsqueda o categoría."}
          </p>
          {!demo && (
            <button className={linkButton} onClick={chooseDemo}>
              Explorar el modo demo <ArrowRight size={16} />
            </button>
          )}
        </div>
      ) : grouped ? (
        sections.map(({ name, apps }) => {
          const Icon = categoryIcons[name];
          const canExpand = known.includes(name) && apps.length > SECTION_LIMIT;
          return (
            <div key={name} className="mt-9" aria-labelledby={`cat-${name}`}>
              <div className="flex items-center justify-between gap-3">
                <h3 id={`cat-${name}`} className="m-0 flex items-center gap-2 font-[Outfit,sans-serif] text-[21px] font-semibold tracking-[-0.4px]">
                  {Icon && <Icon size={22} className="text-[var(--accent)]" />}
                  {name}
                </h3>
                {canExpand && (
                  <button className={`${linkButton} p-[6px] text-[13px]`} onClick={() => setCategory(name)}>
                    Ver todo <ChevronRight size={16} />
                  </button>
                )}
              </div>
              <ul className={grid}>{(canExpand ? apps.slice(0, SECTION_LIMIT) : apps).map(card)}</ul>
            </div>
          );
        })
      ) : (
        <ul className={grid}>{visible.map(card)}</ul>
      )}
    </section>
  );
}
