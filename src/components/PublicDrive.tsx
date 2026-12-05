import { ShieldCheck } from "lucide-react";

export function PublicDrive() {
  return (
    <>
      <section className="mt-[30px] flex items-center gap-[13px] rounded-[12px] bg-[var(--accent-soft)] p-[18px]">
        <div className="grid h-[42px] w-[42px] shrink-0 place-items-center rounded-[12px] bg-[var(--surface)] text-[var(--accent)]">
          <ShieldCheck size={24} />
        </div>
        <div>
          <strong className="font-display text-[14px] leading-[normal] font-semibold">Un espacio pensado para ti</strong>
          <p className="mt-[4px] mb-0 text-[11px] text-[var(--muted)]">
            El navegador no puede detectar qué aplicaciones tienes instaladas en
            Android.
          </p>
        </div>
      </section>
    </>
  );
}
