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
          className="min-w-0 animate-pulse rounded-[13px] border border-[#eeedf2] bg-white p-4 min-[700px]:p-5"
        >
          <div className="flex items-start justify-between">
            <div className="h-[51px] w-[51px] rounded-[15px] bg-[#eceaf2]" />
            <div className="h-[34px] w-[34px] rounded-[9px] bg-[#f3f1f7]" />
          </div>
          <div className="mt-4 h-4 w-3/4 rounded bg-[#eceaf2]" />
          <div className="mt-2 h-3 w-1/3 rounded bg-[#f3f1f7]" />
          <div className="mt-[14px] space-y-2">
            <div className="h-3 w-full rounded bg-[#f3f1f7]" />
            <div className="h-3 w-5/6 rounded bg-[#f3f1f7]" />
          </div>
          <div className="mt-4 flex justify-between border-t border-[#f1eff4] pt-[13px]">
            <div className="h-3 w-1/4 rounded bg-[#eceaf2]" />
            <div className="h-3 w-1/5 rounded bg-[#f3f1f7]" />
          </div>
        </li>
      ))}
    </ul>
  );
}
