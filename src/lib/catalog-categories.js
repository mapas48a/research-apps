export const CATEGORIES = ['Juegos', 'Entretenimiento', 'Productividad', 'Fotografía', 'Herramientas', 'Estilo de vida'];

const CATEGORY_MAP = new Map([
  ['game', 'Juegos'], ['games', 'Juegos'], ['arcade', 'Juegos'],
  ['entertainment', 'Entretenimiento'], ['music & audio', 'Entretenimiento'], ['video players & editors', 'Entretenimiento'], ['media', 'Entretenimiento'], ['multimedia', 'Entretenimiento'],
  ['productivity', 'Productividad'], ['business', 'Productividad'], ['education', 'Productividad'], ['reading', 'Productividad'], ['writing', 'Productividad'], ['office', 'Productividad'],
  ['photography', 'Fotografía'], ['camera', 'Fotografía'], ['graphics', 'Fotografía'],
  ['tools', 'Herramientas'], ['system', 'Herramientas'], ['communication', 'Herramientas'], ['internet', 'Herramientas'], ['security', 'Herramientas'], ['development', 'Herramientas'], ['science & education', 'Productividad'], ['travel & local', 'Estilo de vida'], ['lifestyle', 'Estilo de vida'], ['shopping', 'Estilo de vida'], ['health & fitness', 'Estilo de vida'], ['social', 'Estilo de vida'], ['sports & health', 'Estilo de vida'], ['navigation', 'Estilo de vida'], ['weather', 'Estilo de vida'],
]);

export function mapCategory(value) {
  const values = Array.isArray(value) ? value : [value];
  for (const item of values) {
    if (typeof item !== 'string') continue;
    const normalized = item.trim().toLowerCase().replaceAll('_', ' ');
    if (CATEGORY_MAP.has(normalized)) return CATEGORY_MAP.get(normalized);
    if (CATEGORIES.includes(item)) return item;
  }
  return 'Herramientas';
}
