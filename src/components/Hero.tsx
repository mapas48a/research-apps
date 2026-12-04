import { ArrowRight, Sparkles } from "lucide-react";

export function Hero() {
  return (
    <section className="relative flex min-h-[330px] overflow-hidden rounded-[18px] bg-[#efedf9] leading-[normal] min-[700px]:min-h-[310px]">
      <div className="relative z-[2] max-w-[570px] px-[25px] pt-[31px] pb-[32px] min-[700px]:px-[50px] min-[700px]:py-[41px]">
        <span className="inline-flex items-center gap-[7px] rounded-[30px] border border-solid border-white bg-[#fff9] px-[11px] py-[7px] text-[10px] font-bold text-[#7863bd]">
          <Sparkles size={15} /> Un mundo de apps, a tu alcance
        </span>
        <h1 className="mt-[22px] mb-[14px] [font-family:Outfit,sans-serif] text-[clamp(35px,5vw,58px)] leading-[1.08] font-semibold tracking-[-2px]">
          Descubre algo
          <br />
          <em className="not-italic text-[#7563c7]">extraordinario.</em>
        </h1>
        <p className="my-[1em] max-w-[355px] text-[13px] leading-[1.7] text-[#777488]">
          Buenas ideas, herramientas útiles y nuevas experiencias para tu
          Android. Todo en un mismo lugar.
        </p>
        <button
          className="mt-[14px] inline-flex min-h-[46px] items-center gap-[22px] rounded-[9px] border-0 bg-[#7462c7] px-[18px] py-[14px] text-[12px] font-bold text-white"
          onClick={() =>
            document
              .getElementById("catalogo")
              ?.scrollIntoView({ behavior: "smooth" })
          }
        >
          Explorar aplicaciones <ArrowRight size={18} />
        </button>
      </div>
      <div className="absolute right-[-65px] bottom-[-38px] h-[220px] w-[285px] opacity-[.32] min-[700px]:right-[25px] min-[700px]:bottom-[12px] min-[700px]:h-[270px] min-[700px]:w-[350px] min-[700px]:opacity-100 min-[1050px]:right-[70px]" aria-hidden="true">
        <div className="absolute inset-0 rounded-[50%] border border-solid border-[#c9c3eb]" />
        <div className="absolute inset-[24px] rounded-[50%] border border-solid border-[#c9c3eb]" />
        <div className="absolute top-[30px] left-[45px] grid h-[58px] w-[58px] rotate-[-12deg] place-items-center rounded-[18px] bg-[#f8bb6a] text-[32px] text-[#ac722e] shadow-[0_12px_25px_#8f82bd25] min-[700px]:h-[76px] min-[700px]:w-[76px] min-[700px]:text-[40px]">◉</div>
        <div className="absolute top-[20px] right-[38px] grid h-[58px] w-[58px] rotate-[12deg] place-items-center rounded-[18px] bg-[#b9c9f8] text-[32px] text-[#667bcc] shadow-[0_12px_25px_#8f82bd25] min-[700px]:h-[76px] min-[700px]:w-[76px] min-[700px]:text-[40px]">✳</div>
        <div className="absolute bottom-[10px] left-[74px] grid h-[58px] w-[58px] rotate-[10deg] place-items-center rounded-[18px] bg-[#c9e8bb] text-[32px] text-[#70a55c] shadow-[0_12px_25px_#8f82bd25] min-[700px]:h-[76px] min-[700px]:w-[76px] min-[700px]:text-[40px]">▶</div>
        <div className="absolute right-[25px] bottom-[10px] grid h-[58px] w-[58px] rotate-[-10deg] place-items-center rounded-[18px] bg-[#f6b6a9] text-[32px] text-[#c47d70] shadow-[0_12px_25px_#8f82bd25] min-[700px]:h-[76px] min-[700px]:w-[76px] min-[700px]:text-[40px]">✿</div>
        <div className="absolute top-0 left-[130px] text-[30px] text-[#9c90d2]">✧</div>
        <div className="absolute bottom-[15px] left-[16px] text-[30px] text-[#9c90d2]">✦</div>
        <div className="hidden min-[700px]:absolute min-[700px]:top-[115px] min-[700px]:right-[80px] min-[700px]:block min-[700px]:rotate-[-5deg] min-[700px]:text-[11px] min-[700px]:leading-[1.5] min-[700px]:text-[#9a8ec5]">
          pequeñas apps,
          <br />
          <strong>grandes ideas.</strong>
        </div>
      </div>
    </section>
  );
}
