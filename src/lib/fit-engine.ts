import type {
  BodyMeasurements,
  Brand,
  Confidence,
  FitPreference,
  FitResult,
  FitZone,
  Product,
  SizeChart,
  SizeFit,
  ZoneFit,
  ZoneVerdict,
} from "./types.ts";
import { ZONE_LABELS } from "./types.ts";
import { clamp, round1 } from "./measurements.ts";

/**
 * Motor de calce.
 *
 * Entra: un cuerpo, una prenda y la tabla de talles de la marca.
 * Sale: que talle pedir, que tan bien le va a quedar y donde.
 *
 * La idea central es que una tabla de talles sola no alcanza. Dos prendas con
 * la misma tabla calzan distinto segun el corte y la elasticidad de la tela: un
 * top de morley con 25% de elastano perdona ocho centimetros que una camisa de
 * popelina rigida no perdona. Por eso el motor no compara contra el rango
 * publicado sino contra una tolerancia derivada de la prenda.
 */

/** Cuanto se ensancha o se angosta la tolerancia segun el corte. */
const CUT_TOLERANCE: Record<Product["cut"], number> = {
  ajustado: 0.72,
  regular: 1,
  oversize: 1.55,
};

/** Centimetros de contorno que la tela elastizada absorbe, por zona. */
const STRETCH_ALLOWANCE_CM: Record<FitZone, number> = {
  bust: 9,
  waist: 8,
  hip: 9,
  shoulder: 3,
  inseam: 2.5,
  thigh: 6,
};

/**
 * Donde quiere la usuaria que caiga el calce. Se aplica al puntaje, nunca al
 * veredicto: el mapa de calce siempre dice la verdad fisica, y el puntaje dice
 * cuanto le va a gustar a ella.
 */
const PREFERENCE_TARGET: Record<FitPreference, number> = {
  ajustado: 0.5,
  regular: 0,
  holgado: -0.55,
};

/** Zona muerta: adentro de este radio no hay penalizacion. */
const DEAD_ZONE = 0.45;

/** Apretar molesta mas que sobrar: una prenda holgada se usa, una que no cierra no. */
const TIGHT_PENALTY_FACTOR = 1.4;

/** Arriba de este ratio la prenda directamente no entra. */
const HARD_LIMIT = 1.85;

function verdictFor(ratio: number): ZoneVerdict {
  if (ratio > 1.15) return "aprieta";
  if (ratio > DEAD_ZONE) return "ajustado";
  if (ratio >= -DEAD_ZONE) return "perfecto";
  if (ratio >= -1.15) return "holgado";
  return "muy-holgado";
}

/** Peso relativo de cada zona critica segun su orden de importancia en la prenda. */
function zoneWeight(index: number): number {
  return [1, 0.68, 0.42, 0.25][index] ?? 0.15;
}

export interface FitInput {
  measurements: BodyMeasurements;
  preferences: Partial<Record<FitZone, FitPreference>>;
  product: Product;
  chart: SizeChart;
  brand: Brand;
  /** 0..1, cuanta evidencia de talles reales respalda estas medidas. */
  calibrationStrength: number;
  /** true si las medidas salieron de la estimacion por altura y peso. */
  estimated?: boolean;
}

export function evaluateFit(input: FitInput): FitResult {
  const { measurements, preferences, product, chart, brand } = input;

  const zones = product.criticalZones;
  const sizeFits: SizeFit[] = [];

  for (const row of chart.rows) {
    const zoneFits: ZoneFit[] = [];

    zones.forEach((zone, index) => {
      const range = row.ranges[zone];
      const body = measurements[zone];
      if (!range || typeof body !== "number") return;

      // La tabla publicada se corrige por el sesgo real de la marca. Si la
      // marca talla chico, el rango efectivo cubre cuerpos mas chicos que los
      // que anuncia.
      const min = range[0] - brand.vanitySizingBiasCm;
      const max = range[1] - brand.vanitySizingBiasCm;
      const center = (min + max) / 2;
      const halfSpan = (max - min) / 2;

      const tolerance =
        halfSpan * CUT_TOLERANCE[product.cut] +
        product.stretch * STRETCH_ALLOWANCE_CM[zone] * 0.5;

      const easeCm = body - center;
      const ratio = tolerance > 0 ? easeCm / tolerance : 0;

      zoneFits.push({
        zone,
        verdict: verdictFor(ratio),
        easeCm: round1(easeCm),
        ratio: round1(ratio * 100) / 100,
        weight: zoneWeight(index),
      });
    });

    sizeFits.push({
      size: row.label,
      score: scoreZones(zoneFits, preferences),
      zones: zoneFits,
      available: product.availableSizes.includes(row.label),
    });
  }

  const ranked = [...sizeFits]
    .filter((s) => s.zones.length > 0)
    .sort((a, b) => b.score - a.score || sizeIndex(chart, a) - sizeIndex(chart, b));

  const availableRanked = ranked.filter((s) => s.available);
  const recommended = availableRanked[0] ?? null;
  const runnerUp = availableRanked[1] ?? null;

  return {
    recommended,
    runnerUp,
    all: sizeFits,
    confidence: confidenceOf(input),
    notes: buildNotes({ ...input, recommended, ranked }),
  };
}

function sizeIndex(chart: SizeChart, fit: SizeFit): number {
  return chart.rows.findIndex((r) => r.label === fit.size);
}

function scoreZones(
  zoneFits: ZoneFit[],
  preferences: Partial<Record<FitZone, FitPreference>>,
): number {
  if (zoneFits.length === 0) return 0;

  let penalty = 0;
  let weightSum = 0;
  let blocked = false;

  for (const zf of zoneFits) {
    const target = PREFERENCE_TARGET[preferences[zf.zone] ?? "regular"];
    const deviation = zf.ratio - target;
    const magnitude = Math.max(0, Math.abs(deviation) - DEAD_ZONE);
    const directional = deviation > 0 ? magnitude * TIGHT_PENALTY_FACTOR : magnitude;

    penalty += directional * 38 * zf.weight;
    weightSum += zf.weight;
    if (zf.ratio > HARD_LIMIT) blocked = true;
  }

  const score = clamp(100 - penalty / weightSum, 0, 100);
  return Math.round(blocked ? Math.min(score, 14) : score);
}

function confidenceOf(input: FitInput): Confidence {
  const { measurements, calibrationStrength, estimated } = input;
  const hasCore =
    typeof measurements.bust === "number" &&
    typeof measurements.waist === "number" &&
    typeof measurements.hip === "number";

  if (!hasCore) return "baja";
  if (estimated && calibrationStrength < 0.4) return "baja";
  if (calibrationStrength >= 0.65) return "alta";
  if (calibrationStrength >= 0.35 || !estimated) return "media";
  return "baja";
}

function buildNotes(
  ctx: FitInput & { recommended: SizeFit | null; ranked: SizeFit[] },
): string[] {
  const { product, brand, recommended, ranked, calibrationStrength, estimated } = ctx;
  const notes: string[] = [];

  if (!recommended) {
    notes.push("No hay stock de ningun talle que te sirva en esta prenda.");
    return notes;
  }

  const bestOverall = ranked[0];
  if (bestOverall && !bestOverall.available && bestOverall.size !== recommended.size) {
    notes.push(
      `Tu talle ideal seria el ${bestOverall.size}, pero esta sin stock. El ${recommended.size} es lo mas cercano.`,
    );
  }

  const tight = recommended.zones.filter(
    (z) => z.verdict === "aprieta" || z.verdict === "ajustado",
  );
  const loose = recommended.zones.filter((z) => z.verdict === "muy-holgado");

  for (const z of tight.slice(0, 2)) {
    const zoneName = ZONE_LABELS[z.zone].toLowerCase();
    if (z.verdict === "aprieta" && product.stretch >= 0.15) {
      notes.push(
        `En ${zoneName} te va a quedar al limite, pero la tela tiene ${Math.round(product.stretch * 100)}% de elastano y cede.`,
      );
    } else if (z.verdict === "aprieta") {
      notes.push(
        `Ojo con ${zoneName}: ${product.fabric.toLowerCase()} no cede, y te faltan ${Math.abs(z.easeCm).toFixed(0)} cm de margen.`,
      );
    } else {
      notes.push(`Te va a marcar en ${zoneName}, que es como esta pensada la prenda.`);
    }
  }

  for (const z of loose.slice(0, 1)) {
    notes.push(
      `Te va a sobrar bastante en ${ZONE_LABELS[z.zone].toLowerCase()}: da para entallar.`,
    );
  }

  if (Math.abs(brand.vanitySizingBiasCm) >= 1) {
    notes.push(
      brand.vanitySizingBiasCm > 0
        ? `${brand.name} talla mas chico que su propia tabla. Ya lo compensamos.`
        : `${brand.name} talla mas grande que su propia tabla. Ya lo compensamos.`,
    );
  }

  if (calibrationStrength < 0.35) {
    notes.push(
      estimated
        ? "Estas medidas son estimadas. Deciles que talle usas en dos marcas y esto se vuelve preciso."
        : "Agregando que talle usas en otra marca subimos la precision de esta recomendacion.",
    );
  }

  return notes;
}

/**
 * Titular del calce.
 *
 * Mira el puntaje y el mapa juntos, porque por separado se contradicen: un
 * vestido al cuerpo puede puntuar 89 y al mismo tiempo marcar las tres zonas
 * como ajustadas, y decir "te queda impecable" arriba de eso suena a error.
 */
export function fitLabel(fit: SizeFit): string {
  const { score, zones } = fit;
  const tight = zones.some((z) => z.verdict === "aprieta");
  const snug = zones.some((z) => z.verdict === "ajustado");
  const veryLoose = zones.some((z) => z.verdict === "muy-holgado");

  if (score < 30) return "No es tu talle";
  if (tight) return score >= 55 ? "Te queda al limite" : "Te va a apretar";
  if (score >= 84) {
    // "Impecable" solo si el mapa no marca una sola zona: cualquier otra cosa
    // contradice a los chips que estan justo al lado.
    if (zones.every((z) => z.verdict === "perfecto")) return "Te queda impecable";
    if (snug) return "Te queda al cuerpo";
    return "Te queda suelto";
  }
  if (score >= 66) return veryLoose ? "Te va a quedar suelto" : "Te queda bien";
  if (score >= 45) return "Te puede servir";
  return "Arriesgado";
}
