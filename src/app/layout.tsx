import type { Metadata } from "next";
import "./globals.css";
import "./touch.css";

export const metadata: Metadata = {
  title: "Research Apps",
  description: "Busca aplicaciones Android y guárdalas en Google Drive.",
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return <html lang="es"><body>{children}</body></html>;
}
