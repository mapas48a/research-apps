import {
  Camera,
  Clapperboard,
  Gamepad2,
  Heart,
  LayoutGrid,
  NotebookPen,
  Wrench,
  type LucideIcon,
} from "lucide-react";

export const categoryIcons: Record<string, LucideIcon> = {
  Todas: LayoutGrid,
  Productividad: NotebookPen,
  Fotografía: Camera,
  Entretenimiento: Clapperboard,
  Juegos: Gamepad2,
  Herramientas: Wrench,
  "Estilo de vida": Heart,
};
