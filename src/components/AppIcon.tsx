import { useState } from "react";
import type { App } from "@/lib/client-catalog";

type Props = { app: App; size: number };

export function AppIcon({ app, size }: Props) {
  const [failed, setFailed] = useState(false);
  const radius = Math.round(size * 0.225);
  const style = { width: size, height: size, borderRadius: radius };
  if (app.iconUrl && !failed)
    return (
      // eslint-disable-next-line @next/next/no-img-element -- images come from third-party catalogs
      <img
        src={app.iconUrl}
        alt=""
        width={size}
        height={size}
        loading="lazy"
        referrerPolicy="no-referrer"
        className="shrink-0 bg-[var(--surface-2)] object-cover shadow-[0_6px_18px_var(--shadow)]"
        style={style}
        onError={() => setFailed(true)}
      />
    );
  return (
    <div
      className="grid shrink-0 place-items-center font-display font-bold text-[var(--ink)] shadow-[0_6px_18px_var(--shadow)]"
      style={{ ...style, backgroundColor: app.color, fontSize: size * 0.45 }}
      aria-hidden="true"
    >
      {app.name.charAt(0).toUpperCase()}
    </div>
  );
}
