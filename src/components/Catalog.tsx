import { AppCard } from "@/components/AppCard";
import { ArrowRight, Grid2X2, Search } from "lucide-react";
import { categories, type App, type View } from "@/lib/client-catalog";

type Props = {
  view: View;
  visible: App[];
  query: string;
  setQuery: (value: string) => void;
  source: string;
  setSource: (value: string) => void;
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
  source,
  setSource,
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
    <section className="catalog" id="catalogo">
      <div className="section-heading">
        <div>
          <span className="section-kicker">
            <span className="tiny-square" /> LA BIBLIOTECA
          </span>
          <h2>
            {view === "saved"
              ? "Tus aplicaciones guardadas"
              : "Explora el catálogo"}
          </h2>
          <p>
            {view === "saved"
              ? "Todo lo que quieres tener a mano."
              : "Encuentra algo nuevo para hacer más con tu móvil."}
          </p>
        </div>
        <div className="catalog-count">
          <Grid2X2 size={17} /> {visible.length} aplicaciones
        </div>
      </div>
      <div className="controls">
        <form
          className="search"
          action="/api/catalog"
          method="get"
          onSubmit={(event) => event.preventDefault()}
        >
          <Search size={19} />
          <label className="sr-only" htmlFor="search">
            Buscar aplicaciones
          </label>
          <input
            id="search"
            name="q"
            type="search"
            placeholder="Buscar aplicaciones..."
            value={query}
            onChange={(event) => setQuery(event.target.value)}
          />
          <span>⌘ K</span>
        </form>
        <label htmlFor="source">Fuente</label>
        <select
          id="source"
          value={source}
          onChange={(event) => setSource(event.target.value)}
        >
          <option value="fdroid">F-Droid</option>
          <option value="aptoide">Aptoide</option>
          <option value="apkcube">APKCube (requiere clave)</option>
          <option value="uptodown">Uptodown (sitio externo)</option>
        </select>
        <div className="category-scroll" aria-label="Filtrar por categoría">
          {categories.map((item) => (
            <button
              key={item}
              className={category === item ? "selected" : ""}
              aria-pressed={category === item}
              onClick={() => setCategory(item)}
            >
              {item}
            </button>
          ))}
        </div>
      </div>
      {notice && (
        <p className="notice" role="status">
          {notice}
        </p>
      )}
      {!demo && source === "uptodown" ? (
        <div className="empty">
          <h3>Buscar en Uptodown</h3>
          <p>
            La búsqueda se abre en el sitio externo. No está integrada con
            Google Drive.
          </p>
          {query.trim().length >= 3 && (
            <a
              className="download"
              href={`https://en.uptodown.com/android/search?query=${encodeURIComponent(query.trim().slice(0, 39))}`}
              target="_blank"
              rel="noopener noreferrer"
            >
              Abrir búsqueda en Uptodown
            </a>
          )}
        </div>
      ) : !demo && query.trim().length < 2 ? (
        <div className="empty">
          Escribe al menos dos caracteres para buscar aplicaciones.
        </div>
      ) : loading ? (
        <div className="empty">Cargando aplicaciones…</div>
      ) : error ? (
        <div className="empty">
          <h3>No pudimos cargar el catálogo</h3>
          <p>{error}</p>
          <button className="text-button" onClick={chooseDemo}>
            Explorar el modo demo <ArrowRight size={16} />
          </button>
        </div>
      ) : visible.length === 0 ? (
        <div className="empty">
          <h3>No hay aplicaciones aquí todavía</h3>
          <p>
            {view === "saved"
              ? "Guarda alguna aplicación para encontrarla aquí."
              : "Prueba otra búsqueda o categoría."}
          </p>
          {!demo && (
            <button className="text-button" onClick={chooseDemo}>
              Explorar el modo demo <ArrowRight size={16} />
            </button>
          )}
        </div>
      ) : (
        <ul className="app-grid">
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
