export function CatalogSkeleton() {
  return (
    <ul
      className="mt-5 grid list-none grid-cols-2 gap-3 p-0 min-[700px]:grid-cols-3 min-[700px]:gap-4 min-[1350px]:grid-cols-4"
      aria-busy="true"
      aria-label="Cargando aplicaciones"
    >
      {Array.from({ length: 8 }, (_, index) => (
        <li
          key={index}
          className="min-w-0 animate-pulse rounded-[20px] border border-[var(--line)] bg-[var(--surface)] p-4 min-[700px]:p-5"
        >
          <div className="flex items-start justify-between">
            <div className="h-[72px] w-[72px] rounded-[16px] bg-[var(--surface-2)]" />
            <div className="h-[36px] w-[36px] rounded-full bg-[var(--surface-2)]" />
          </div>
          <div className="mt-4 h-4 w-3/4 rounded bg-[var(--surface-2)]" />
          <div className="mt-2 h-3 w-1/3 rounded bg-[var(--surface-2)]" />
          <div className="mt-[14px] space-y-2">
            <div className="h-3 w-full rounded bg-[var(--surface-2)]" />
            <div className="h-3 w-5/6 rounded bg-[var(--surface-2)]" />
          </div>
          <div className="mt-4 flex justify-between border-t border-[var(--line)] pt-[13px]">
            <div className="h-3 w-1/4 rounded bg-[var(--surface-2)]" />
            <div className="h-3 w-1/5 rounded bg-[var(--surface-2)]" />
          </div>
        </li>
      ))}
    </ul>
  );
}
