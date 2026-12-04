import type { Metadata } from "next";
import "./globals.css";
import "./touch.css";

export const metadata: Metadata = {
  title: "Apkoteca — tu biblioteca Android",
  description: "Explora y organiza aplicaciones para Android.",
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return <html lang="es"><body>{children}</body></html>;
}
