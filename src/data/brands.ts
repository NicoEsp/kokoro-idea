import type { Brand, GarmentCategory, SizeChart } from "@/lib/types";

/**
 * Marcas y tablas de talles.
 *
 * Son ficticias a proposito: el prototipo no usa datos ni marcas reales. Pero
 * las tablas si estan construidas sobre rangos antropometricos realistas, y las
 * tres marcas tallan distinto entre si a proposito, porque ese es exactamente
 * el problema que el producto resuelve: un 40 no significa lo mismo en dos
 * marcas, y la usuaria lo sabe pero no lo puede calcular.
 */

export const BRANDS: Brand[] = [
  {
    id: "vera-bruno",
    name: "Vera Bruno",
    tagline: "Sastreria contemporanea",
    // Talla chico: su M real cubre cuerpos 1,8 cm por debajo de lo que publica.
    vanitySizingBiasCm: 1.8,
    accent: "#7C2D4A",
  },
  {
    id: "sur-y-ola",
    name: "Sur & Ola",
    tagline: "Denim y basicos de todos los dias",
    vanitySizingBiasCm: 0,
    accent: "#2C4C6B",
  },
  {
    id: "malva",
    name: "Malva",
    tagline: "Diseno de autor, del 1 al 4XL",
    // Talla generoso y ademas extiende el rango hacia arriba.
    vanitySizingBiasCm: -1.2,
    accent: "#6B4E9B",
  },
];

/**
 * Marcas de referencia para la calibracion. La usuaria no dice cuanto mide:
 * dice que talle usa en marcas que ya conoce, y de ahi inferimos el cuerpo.
 * Tambien son genericas, sin nombres reales.
 */
export const REFERENCE_BRANDS: Brand[] = [
  {
    id: "ref-fast-eu",
    name: "Cadena europea de fast fashion",
    tagline: "La que esta en todos los shoppings",
    vanitySizingBiasCm: 2.2,
    accent: "#8A8A8A",
  },
  {
    id: "ref-denim-us",
    name: "Denim clasico americano",
    tagline: "Jeans con talle numerico",
    vanitySizingBiasCm: -0.8,
    accent: "#4A5D75",
  },
  {
    id: "ref-local-ar",
    name: "Marca argentina de shopping",
    tagline: "Talles 1 a 4",
    vanitySizingBiasCm: 3.5,
    accent: "#9B7A4E",
  },
  {
    id: "ref-deportiva",
    name: "Marca deportiva global",
    tagline: "Calzas y tops",
    vanitySizingBiasCm: -1.5,
    accent: "#5C7A5C",
  },
];

export const ALL_BRANDS: Brand[] = [...BRANDS, ...REFERENCE_BRANDS];

const ALPHA_CATEGORIES: GarmentCategory[] = [
  "vestido",
  "top",
  "remera",
  "camisa",
  "campera",
  "falda",
];

/** Escala alfabetica estandar, en medidas corporales. */
function alphaRows(extended = false) {
  const base = [
    { label: "XS", ranges: { bust: [80, 84], waist: [62, 66], hip: [88, 92], shoulder: [35, 36.5] } },
    { label: "S", ranges: { bust: [84, 88], waist: [66, 70], hip: [92, 96], shoulder: [36.5, 38] } },
    { label: "M", ranges: { bust: [88, 93], waist: [70, 75], hip: [96, 101], shoulder: [38, 39.5] } },
    { label: "L", ranges: { bust: [93, 99], waist: [75, 81], hip: [101, 107], shoulder: [39.5, 41] } },
    { label: "XL", ranges: { bust: [99, 105], waist: [81, 87], hip: [107, 113], shoulder: [41, 42.5] } },
    { label: "XXL", ranges: { bust: [105, 112], waist: [87, 94], hip: [113, 120], shoulder: [42.5, 44] } },
  ];
  const plus = [
    { label: "3XL", ranges: { bust: [112, 120], waist: [94, 102], hip: [120, 128], shoulder: [44, 45.5] } },
    { label: "4XL", ranges: { bust: [120, 129], waist: [102, 111], hip: [128, 137], shoulder: [45.5, 47] } },
  ];
  return (extended ? [...base, ...plus] : base) as SizeChart["rows"];
}

/** Escala numerica argentina para prendas de la cintura para abajo. */
function numericRows(extended = false) {
  const base = [
    { label: "34", ranges: { waist: [62, 65], hip: [88, 91], thigh: [50, 52] } },
    { label: "36", ranges: { waist: [65, 68], hip: [91, 94], thigh: [52, 54] } },
    { label: "38", ranges: { waist: [68, 72], hip: [94, 98], thigh: [54, 56] } },
    { label: "40", ranges: { waist: [72, 76], hip: [98, 102], thigh: [56, 58.5] } },
    { label: "42", ranges: { waist: [76, 81], hip: [102, 107], thigh: [58.5, 61] } },
    { label: "44", ranges: { waist: [81, 86], hip: [107, 112], thigh: [61, 64] } },
  ];
  const plus = [
    { label: "46", ranges: { waist: [86, 92], hip: [112, 118], thigh: [64, 67] } },
    { label: "48", ranges: { waist: [92, 98], hip: [118, 124], thigh: [67, 70] } },
  ];
  return (extended ? [...base, ...plus] : base) as SizeChart["rows"];
}

export const SIZE_CHARTS: SizeChart[] = [
  // --- Marcas del catalogo -----------------------------------------------
  { id: "vb-alpha", brandId: "vera-bruno", categories: ALPHA_CATEGORIES, system: "alpha", rows: alphaRows() },
  { id: "vb-num", brandId: "vera-bruno", categories: ["jean", "pantalon"], system: "AR", rows: numericRows() },
  { id: "so-alpha", brandId: "sur-y-ola", categories: ALPHA_CATEGORIES, system: "alpha", rows: alphaRows() },
  { id: "so-num", brandId: "sur-y-ola", categories: ["jean", "pantalon"], system: "AR", rows: numericRows(true) },
  { id: "mv-alpha", brandId: "malva", categories: ALPHA_CATEGORIES, system: "alpha", rows: alphaRows(true) },
  { id: "mv-num", brandId: "malva", categories: ["jean", "pantalon"], system: "AR", rows: numericRows(true) },

  // --- Marcas de referencia para calibrar --------------------------------
  { id: "ref-fast-eu-alpha", brandId: "ref-fast-eu", categories: ALPHA_CATEGORIES, system: "alpha", rows: alphaRows() },
  { id: "ref-fast-eu-num", brandId: "ref-fast-eu", categories: ["jean", "pantalon"], system: "EU", rows: numericRows() },
  { id: "ref-denim-us-num", brandId: "ref-denim-us", categories: ["jean", "pantalon"], system: "AR", rows: numericRows(true) },
  {
    id: "ref-local-ar-alpha",
    brandId: "ref-local-ar",
    categories: ALPHA_CATEGORIES,
    system: "AR",
    rows: [
      { label: "1", ranges: { bust: [82, 87], waist: [63, 68], hip: [90, 95] } },
      { label: "2", ranges: { bust: [87, 92], waist: [68, 73], hip: [95, 100] } },
      { label: "3", ranges: { bust: [92, 98], waist: [73, 79], hip: [100, 106] } },
      { label: "4", ranges: { bust: [98, 105], waist: [79, 86], hip: [106, 113] } },
    ],
  },
  {
    id: "ref-deportiva-alpha",
    brandId: "ref-deportiva",
    categories: ALPHA_CATEGORIES,
    system: "alpha",
    rows: alphaRows(true),
  },
];

export function getBrand(brandId: string): Brand | undefined {
  return ALL_BRANDS.find((b) => b.id === brandId);
}

export function getChartById(chartId: string): SizeChart | undefined {
  return SIZE_CHARTS.find((c) => c.id === chartId);
}

/** Lookup que consume el calibrador: marca + categoria -> tabla. */
export function findChart(
  brandId: string,
  category: GarmentCategory,
): SizeChart | undefined {
  return SIZE_CHARTS.find(
    (c) => c.brandId === brandId && c.categories.includes(category),
  );
}
