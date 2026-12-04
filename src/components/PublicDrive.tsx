import { ShieldCheck, Sparkles } from "lucide-react";
import { request } from "@/lib/client-catalog";

type Props = {
  demo: boolean;
  backendDemo: boolean;
  notice: string;
  setNotice: (notice: string) => void;
};

export function PublicDrive({ demo, backendDemo, notice, setNotice }: Props) {
  return (
    <>
      <section className="mt-[30px] rounded-[16px] border border-[#eeedf3] bg-white p-[26px]">
        <h2 className="mb-[8px] font-display text-[23px] leading-[normal] font-semibold">Guardar un APK en Drive</h2>
        <p className="my-[1em] leading-[1.6] text-[#807e8e]">
          Introduce una URL directa de un APK de f-droid.org/repo. No necesitas
          iniciar sesión.
        </p>
        <form
          className="mt-[24px] flex flex-col"
          action="/api/drive/save"
          method="post"
          onSubmit={async (event) => {
            event.preventDefault();
            const form = new FormData(event.currentTarget);
            if (demo || backendDemo) {
              setNotice("Modo demo: no se ha subido ningún archivo.");
              return;
            }
            try {
              const data = await request("/api/drive/save", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ url: form.get("url") }),
              });
              setNotice(
                typeof data === "object" &&
                  data !== null &&
                  "demo" in data &&
                  data.demo === true
                  ? "Modo demo: no se ha subido ningún archivo."
                  : "APK guardado en Drive.",
              );
            } catch (err) {
              setNotice(
                err instanceof Error
                  ? err.message
                  : "No se pudo guardar el APK.",
              );
            }
          }}
        >
          <label className="mb-[8px] text-[12px] font-bold" htmlFor="public-apk-url">URL directa del APK de F-Droid</label>
          <input
            className="mb-[18px] min-h-[48px] rounded-[8px] border border-[#d8d5e0] p-[12px] text-[16px]"
            id="public-apk-url"
            name="url"
            type="url"
            placeholder="https://f-droid.org/repo/…apk"
            required
          />
          <button className="inline-flex min-h-[46px] items-center justify-center gap-[22px] rounded-[9px] border-0 bg-[#7462c7] px-[18px] py-[14px] text-[12px] font-bold text-white">Guardar APK en Drive</button>
        </form>
        {notice && (
          <p className="my-[1em] rounded-[8px] bg-[#f2effc] p-[12px] text-[12px] leading-[1.6] text-[#807e8e]" role="status">
            {notice}
          </p>
        )}
      </section>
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
