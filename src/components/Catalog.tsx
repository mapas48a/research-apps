import { AppCard } from "@/components/AppCard";
import { ArrowRight, Grid2X2, Search } from "lucide-react";
import { categories, type App, type View } from "@/lib/client-catalog";

type Props = {
  view: View;
  visible: App[];
  query: string;
  setQuery: (value: string) => void;
  category: string;
  setCategory: (value: string) => void;
  saved: string[];
  demo: boolean;
  backendDemo: boolean;
  loading: boolean;
  error: string;
  notice: string;
  setNotice: (value: string) => void;
  chooseDemo: () => void;
  save: (app: App) => void;
};

export function Catalog({
  view,
  visible,
  query,
  setQuery,
  category,
  setCategory,
  saved,
  demo,
  backendDemo,
  loading,
  error,
  notice,
  setNotice,
  chooseDemo,
  save,
}: Props) {
  return (
    <section className="pt-[43px]" id="catalogo">
      <div className="min-[700px]:flex min-[700px]:items-end min-[700px]:justify-between">
        <div>
          <span className="flex items-center gap-[7px] text-[10px] font-bold tracking-[1.1px] text-[#938cab]">
            <span className="h-[7px] w-[7px] rounded-[2px] bg-[#a99cde]" /> LA BIBLIOTECA
          </span>
          <h2 className="mt-[10px] mb-[7px] font-[Outfit,sans-serif] text-[27px] leading-[1.15] font-semibold tracking-[-0.8px]">
            {view === "saved"
              ? "Tus aplicaciones guardadas"
              : "Explora el catálogo"}
          </h2>
          <p className="m-0 text-[13px] leading-[1.6] text-[var(--muted)]">
            {view === "saved"
              ? "Todo lo que quieres tener a mano."
              : "Encuentra algo nuevo para hacer más con tu móvil."}
          </p>
        </div>
        <div className="hidden items-center gap-2 text-[11px] text-[#a09ba9] min-[700px]:flex">
          <Grid2X2 size={17} /> {visible.length} aplicaciones
        </div>
      </div>
      <div className="mt-[25px] min-[700px]:flex min-[700px]:items-center min-[700px]:gap-[15px]">
        <form
          className="flex h-12 items-center gap-[10px] rounded-[10px] border border-[#e9e7ef] bg-white px-[14px] text-[#a19cab] min-[700px]:w-[250px] min-[700px]:shrink-0"
          action="/api/catalog"
          method="get"
          onSubmit={(event) => event.preventDefault()}
        >
          <Search size={19} />
          <label className="sr-only" htmlFor="search">
            Buscar aplicaciones
          </label>
          <input
            className="min-w-0 flex-1 border-0 bg-transparent text-[16px] text-[var(--ink)] placeholder:text-[#aaa7b3] min-[700px]:text-[12px]"
            id="search"
            name="q"
            type="search"
            placeholder="Buscar aplicaciones..."
            value={query}
            onChange={(event) => setQuery(event.target.value)}
          />
          <span className="hidden text-[11px] text-[#bbb7c3] min-[700px]:block">⌘ K</span>
        </form>
        <div className="-mx-[18px] mt-[17px] flex gap-[7px] overflow-auto px-[18px] pb-[7px] [scrollbar-width:none] min-[700px]:m-0 min-[700px]:px-0 min-[700px]:pb-[5px]" aria-label="Filtrar por categoría">
          {categories.map((item) => (
            <button
              key={item}
              className={`min-h-10 whitespace-nowrap rounded-lg border px-[14px] py-[10px] text-[11px] font-semibold ${category === item ? "border-[#7563c6] bg-[#7563c6] text-white" : "border-[#eceaf1] bg-white text-[#85818f]"}`}
              aria-pressed={category === item}
              onClick={() => setCategory(item)}
            >
              {item}
            </button>
          ))}
        </div>
      </div>
      {notice && (
        <p className="my-[1em] rounded-lg bg-[#f2effc] p-3 text-[12px] text-[#65569c]" role="status">
          {notice}
        </p>
      )}
      {!demo && query.trim().length === 1 ? (
        <div className="mt-5 rounded-[14px] border border-[var(--line)] bg-white p-8 text-center text-[var(--muted)]">
          Escribe al menos dos caracteres para buscar aplicaciones.
        </div>
      ) : loading ? (
        <div className="mt-5 rounded-[14px] border border-[var(--line)] bg-white p-8 text-center text-[var(--muted)]">Cargando aplicaciones…</div>
      ) : error ? (
        <div className="mt-5 rounded-[14px] border border-[var(--line)] bg-white p-8 text-center text-[var(--muted)]">
          <h3 className="my-[1em] font-[Outfit,sans-serif] text-[18px] font-semibold text-[var(--ink)]">No pudimos cargar el catálogo</h3>
          <p className="my-[1em]">{error}</p>
          <button className="inline-flex items-center gap-2 border-0 bg-transparent p-[10px] font-bold text-[var(--purple)]" onClick={chooseDemo}>
            Explorar el modo demo <ArrowRight size={16} />
          </button>
        </div>
      ) : visible.length === 0 ? (
        <div className="mt-5 rounded-[14px] border border-[var(--line)] bg-white p-8 text-center text-[var(--muted)]">
          <h3 className="my-[1em] font-[Outfit,sans-serif] text-[18px] font-semibold text-[var(--ink)]">No hay aplicaciones aquí todavía</h3>
          <p className="my-[1em]">
            {view === "saved"
              ? "Guarda alguna aplicación para encontrarla aquí."
              : "Prueba otra búsqueda o categoría."}
          </p>
          {!demo && (
            <button className="inline-flex items-center gap-2 border-0 bg-transparent p-[10px] font-bold text-[var(--purple)]" onClick={chooseDemo}>
              Explorar el modo demo <ArrowRight size={16} />
            </button>
          )}
        </div>
      ) : (
        <ul className="mt-5 grid list-none grid-cols-2 gap-3 p-0 min-[700px]:grid-cols-3 min-[700px]:gap-4 min-[1350px]:grid-cols-4">
          {visible.map((app) => (
            <AppCard
              key={app.id}
              app={app}
              saved={saved.includes(app.id)}
              allowDownload={!demo && !backendDemo}
              save={save}
              setNotice={setNotice}
            />
          ))}
        </ul>
      )}
    </section>
  );
}
