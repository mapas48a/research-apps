export type App = {
  id: string;
  name: string;
  developer: string;
  category: string;
  description: string;
  version: string;
  size: string;
  color: string;
  icon: string;
  rating?: number;
  downloads?: number;
  downloadUrl?: string;
  iconUrl?: string;
  graphicUrl?: string;
};
export type Status = {
  configured: boolean;
  authenticated: boolean;
  driveConnected: boolean;
  demo: boolean;
};
export type View = "catalog" | "saved" | "admin";
export const demoApps: App[] = [
  {
    id: "demo-1",
    name: "Luma Camera",
    developer: "Luma Studio",
    category: "Fotografía",
    description: "Captura los pequeños grandes momentos.",
    version: "2.4.1",
    size: "24 MB",
    color: "#f7bd67",
    icon: "◉",
  },
  {
    id: "demo-2",
    name: "Pocket Notes",
    developer: "Goodday Labs",
    category: "Productividad",
    description: "Un lugar para todas tus ideas.",
    version: "1.8.0",
    size: "12 MB",
    color: "#b9c9f8",
    icon: "✳",
  },
  {
    id: "demo-3",
    name: "Orbit Player",
    developer: "Orbit Apps",
    category: "Entretenimiento",
    description: "Tu música, a tu manera.",
    version: "3.2.0",
    size: "31 MB",
    color: "#c9e8bb",
    icon: "▶",
  },
  {
    id: "demo-4",
    name: "Daybreak",
    developer: "Daybreak Co.",
    category: "Estilo de vida",
    description: "Haz espacio para sentirte bien.",
    version: "1.5.2",
    size: "18 MB",
    color: "#f6b6a9",
    icon: "☼",
  },
  {
    id: "demo-5",
    name: "Pixel Quest",
    developer: "Tiny Worlds",
    category: "Juegos",
    description: "Una gran aventura en un mundo pequeño.",
    version: "4.0.1",
    size: "86 MB",
    color: "#d5c3ed",
    icon: "✦",
  },
  {
    id: "demo-6",
    name: "Field Guide",
    developer: "Outside Studio",
    category: "Herramientas",
    description: "Descubre lo que crece a tu alrededor.",
    version: "2.1.0",
    size: "42 MB",
    color: "#a9d9d0",
    icon: "❋",
  },
];
export const categories = [
  "Todas",
  "Productividad",
  "Fotografía",
  "Entretenimiento",
  "Juegos",
  "Herramientas",
  "Estilo de vida",
];
export const appShelfCategories = [
  "Entretenimiento",
  "Productividad",
  "Fotografía",
  "Herramientas",
  "Estilo de vida",
] as const;
export const shelfCategories = [...appShelfCategories, "Juegos"] as const;

export function parseApps(value: unknown): App[] {
  const list = Array.isArray(value)
    ? value
    : typeof value === "object" && value !== null && "items" in value
      ? value.items
      : null;
  if (!Array.isArray(list))
    throw new Error("El catálogo devolvió un formato inesperado.");
  return list.map((item: unknown, index: number) => {
    if (
      typeof item !== "object" ||
      item === null ||
      !("name" in item) ||
      typeof item.name !== "string" ||
      !("id" in item) ||
      (typeof item.id !== "string" && typeof item.id !== "number")
    )
      throw new Error("El catálogo contiene una aplicación inválida.");
    const get = (key: string, fallback: string) =>
      key in item && typeof item[key as keyof typeof item] === "string"
        ? String(item[key as keyof typeof item])
        : fallback;
    return {
      id: String(item.id),
      name: item.name,
      developer: get("developer", "Desarrollador"),
      category: get("category", "Herramientas"),
      description: get("description", "Aplicación para Android."),
      version: get("version", "—"),
      size: get("size", "—"),
      color: ["#f7bd67", "#b9c9f8", "#c9e8bb", "#f6b6a9"][index % 4],
      icon: item.name.charAt(0).toUpperCase(),
      downloadUrl: get("downloadUrl", ""),
      iconUrl: get("iconUrl", "") || undefined,
      graphicUrl: get("graphicUrl", "") || undefined,
      rating:
        "rating" in item &&
        typeof item.rating === "number" &&
        Number.isFinite(item.rating)
          ? Math.min(5, Math.max(0, item.rating))
          : undefined,
      downloads:
        "downloads" in item &&
        typeof item.downloads === "number" &&
        Number.isFinite(item.downloads) &&
        item.downloads >= 0
          ? item.downloads
          : undefined,
    };
  });
}
export async function request(
  url: string,
  options?: RequestInit,
): Promise<unknown> {
  const response = await fetch(url, options);
  const data: unknown = await response.json().catch(() => null);
  if (!response.ok)
    throw new Error(
      typeof data === "object" &&
      data !== null &&
      "error" in data &&
      typeof data.error === "string"
        ? data.error
        : `No se pudo completar la solicitud (${response.status}).`,
    );
  return data;
}
