import { AppCard } from "@/components/AppCard";
import { CatalogSkeleton } from "@/components/CatalogSkeleton";
import { ArrowRight, ChevronRight, Search } from "lucide-react";
import { categoryIcons } from "@/components/categoryIcons";
import { appShelfCategories, type App, type View } from "@/lib/client-catalog";

type Props = {
  view: View;
  visible: App[];
  shelves: Record<string, App[]>;
  shelvesLoading: Record<string, boolean>;
  mainTab: "apps" | "games";
  setMainTab: (tab: "apps" | "games") => void;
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
const linkButton = "inline-flex min-h-10 items-center gap-2 border-0 bg-transparent px-2 font-bold text-[var(--accent)]";

export function Catalog({
  view,
  visible,
  shelves,
  shelvesLoading,
  mainTab,
  setMainTab,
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
  const searching = query.trim().length > 0;
  const filtered = category !== "Todas" && !searching && view === "catalog";
  const shelfNames = mainTab === "games" ? ["Juegos"] : [...appShelfCategories];
  const card = (app: App, game = false, shelf = false) => (
    <AppCard key={app.id} app={app} saved={saved.includes(app.id)} save={save} open={open} game={game} shelf={shelf} />
  );

  return (
    <section className="pt-9" id="catalogo" aria-labelledby="catalog-title">
      {view === "catalog" && (
        <div className="mb-7 border-b border-[var(--line)]" role="tablist" aria-label="Tipo de catálogo">
          {([ ["apps", "Aplicaciones"], ["games", "Juegos"] ] as const).map(([tab, label]) => (
            <button
              key={tab}
              id={`catalog-tab-${tab}`}
              type="button"
              role="tab"
              aria-selected={mainTab === tab}
              aria-controls="catalog-panel"
              className={`relative mr-7 min-h-[48px] border-0 bg-transparent px-1 text-[15px] font-semibold ${mainTab === tab ? "text-[var(--accent)] after:absolute after:inset-x-0 after:bottom-[-1px] after:h-[3px] after:rounded-full after:bg-[var(--accent)]" : "text-[var(--muted)]"}`}
              onClick={() => setMainTab(tab)}
            >
              {label}
            </button>
          ))}
        </div>
      )}
      <div className="flex items-end justify-between gap-3">
        <div>
          <h2 id="catalog-title" className="mb-1 font-display text-[27px] leading-tight font-semibold tracking-[-0.8px]">
            {view === "saved" ? "Tus aplicaciones guardadas" : filtered ? category : searching ? "Resultados de búsqueda" : mainTab === "games" ? "Juegos para descubrir" : "Descubre aplicaciones"}
          </h2>
          <p className="m-0 text-[13px] leading-relaxed text-[var(--muted)]">
            {view === "saved" ? "Todo lo que quieres tener a mano." : "Encuentra algo nuevo para hacer más con tu móvil."}
          </p>
        </div>
        {!searching && view === "saved" && <span className="hidden text-[11px] text-[var(--muted)] min-[700px]:block">{visible.length} guardadas</span>}
      </div>
      <form
        className="mt-6 flex h-[56px] items-center gap-3 rounded-full border border-[var(--line)] bg-[var(--surface)] px-5 shadow-[0_5px_22px_var(--shadow)] focus-within:border-[var(--accent)]"
        action="/api/catalog"
        method="get"
        onSubmit={(event) => event.preventDefault()}
        role="search"
      >
        <Search size={21} className="shrink-0 text-[var(--accent)]" />
        <label className="sr-only" htmlFor="search">Buscar aplicaciones</label>
        <input
          className="min-w-0 flex-1 border-0 bg-transparent text-[16px] text-[var(--ink)] outline-none placeholder:text-[var(--muted)] focus-visible:outline-none"
          id="search"
          name="q"
          type="search"
          placeholder="Buscar aplicaciones, juegos y herramientas"
          value={query}
          onChange={(event) => setQuery(event.target.value)}
        />
      </form>
      {notice && <p className="my-4 rounded-lg bg-[var(--accent-soft)] p-3 text-[12px] text-[var(--accent)]" role="status">{notice}</p>}
      <div id="catalog-panel" role="tabpanel" aria-labelledby={`catalog-tab-${mainTab}`}>
        {view === "catalog" && !searching && !filtered ? (
          <div className="mt-7 space-y-8">
            {shelfNames.map((name) => {
              const Icon = categoryIcons[name];
              const items = shelves[name] ?? [];
              const isLoading = demo ? false : (shelvesLoading[name] ?? false);
              return (
                <section key={name} aria-labelledby={`shelf-${name}`}>
                  <div className="mb-3 flex items-center justify-between gap-3">
                    <h3 id={`shelf-${name}`} className="m-0 flex items-center gap-2 font-display text-[20px] font-semibold tracking-[-0.35px]">
                      {Icon && <Icon size={21} className="text-[var(--accent)]" aria-hidden="true" />}{name}
                    </h3>
                    <button type="button" className={`${linkButton} text-[13px]`} onClick={() => setCategory(name)}>
                      Ver todo <ChevronRight size={16} aria-hidden="true" />
                    </button>
                  </div>
                  {isLoading ? (
                    <div className="flex gap-3 overflow-hidden pb-1" aria-label={`Cargando ${name}`} aria-busy="true">
                      {[0, 1, 2].map((n) => <div key={n} className="h-[220px] min-w-[76%] animate-pulse rounded-[20px] border border-[var(--line)] bg-[var(--surface-2)] min-[540px]:min-w-[260px]" />)}
                    </div>
                  ) : items.length ? (
                    <ul className="-mx-[18px] flex snap-x snap-mandatory gap-3 overflow-x-auto overscroll-x-contain px-[18px] pb-3 [scrollbar-width:thin] min-[700px]:mx-0 min-[700px]:px-0">
                      {items.slice(0, 20).map((app) => card(app, name === "Juegos", true))}
                    </ul>
                  ) : (
                    <p className="m-0 rounded-[16px] border border-[var(--line)] bg-[var(--surface)] px-4 py-5 text-[13px] text-[var(--muted)]">Todavía no hay contenido en esta sección.</p>
                  )}
                </section>
              );
            })}
          </div>
        ) : searching && !demo && query.trim().length === 1 ? (
          <div className={panel}>Escribe al menos dos caracteres para buscar aplicaciones.</div>
        ) : loading ? (
          <CatalogSkeleton />
        ) : error ? (
          <div className={panel}>
            <h3 className="my-4 font-display text-[18px] font-semibold text-[var(--ink)]">No pudimos cargar el catálogo</h3>
            <p className="my-4">{error}</p>
            <button className={linkButton} onClick={chooseDemo}>Explorar el modo demo <ArrowRight size={16} /></button>
          </div>
        ) : visible.length === 0 ? (
          <div className={panel}>
            <h3 className="my-4 font-display text-[18px] font-semibold text-[var(--ink)]">{view === "saved" ? "Aún no tienes aplicaciones guardadas" : "No hay aplicaciones aquí todavía"}</h3>
            <p className="my-4">{view === "saved" ? "Guarda alguna aplicación para encontrarla aquí." : "Prueba otra búsqueda o categoría."}</p>
            {!demo && !searching && view === "catalog" && <button className={linkButton} onClick={chooseDemo}>Explorar el modo demo <ArrowRight size={16} /></button>}
          </div>
        ) : (
          <>
            {filtered && <button type="button" className={`${linkButton} mt-4`} onClick={() => setCategory("Todas")}>← Volver a explorar</button>}
            <ul className="mt-4 grid list-none grid-cols-1 gap-3 p-0 min-[500px]:grid-cols-2 min-[700px]:grid-cols-3 min-[700px]:gap-4 min-[1350px]:grid-cols-4">
              {visible.map((app) => card(app, app.category === "Juegos"))}
            </ul>
          </>
        )}
      </div>
    </section>
  );
}
