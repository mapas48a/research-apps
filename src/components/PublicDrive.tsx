import { ShieldCheck, Sparkles } from "lucide-react";

export function PublicDrive() {
  return (
    <>
      <section className="mt-[30px] flex items-center gap-[13px] rounded-[12px] bg-[#f1eff9] p-[18px]">
        <div className="grid h-[42px] w-[42px] shrink-0 place-items-center rounded-[12px] bg-white text-[#8c7dcb]">
          <ShieldCheck size={24} />
        </div>
        <div>
          <strong className="font-display text-[14px] leading-[normal] font-semibold">Un espacio pensado para ti</strong>
          <p className="mt-[4px] mb-0 text-[11px] text-[#918ba1]">
            El navegador no puede detectar qué aplicaciones tienes instaladas en
            Android.
          </p>
        </div>
        <span className="ml-auto hidden items-center gap-[8px] text-[11px] text-[#a29ab7] min-[700px]:flex">
          Hecho para descubrir <Sparkles size={16} />
        </span>
      </section>
    </>
  );
}
