import type {
  BodyMeasurements,
  Brand,
  FitPreference,
  FitZone,
  Product,
  RejectReason,
  SizeChart,
} from "./types";
import { evaluateFit } from "./fit-engine";
import { estimateMeasurements } from "./measurements";
import { getBrand, getChartById } from "@/data/brands";

/**
 * Audiencia sintetica.
 *
 * El panel de marca no puede mostrar dato de una sola persona, asi que el
 * prototipo genera una audiencia deterministica y le corre el motor de calce
 * real encima. Los numeros del panel no estan escritos a mano: salen de
 * evaluar cada prenda contra cada cuerpo, que es exactamente lo que haria el
 * producto en produccion con usuarias reales.
 */

const COHORT_SIZE = 1200;
const SEED = 20260101;

function mulberry32(seed: number) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Normal por Box-Muller, para que las medidas se distribuyan como se distribuyen. */
function normal(rnd: () => number, mean: number, sd: number): number {
  const u = Math.max(rnd(), 1e-9);
  const v = rnd();
  return mean + sd * Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * v);
}

export interface CohortMember {
  measurements: BodyMeasurements;
  preferences: Partial<Record<FitZone, FitPreference>>;
  /** Afinidad con cada keyword de estilo, 0..1. */
  taste: Map<string, number>;
  pickiness: number;
}

const PREFS: FitPreference[] = ["ajustado", "regular", "holgado"];

const TASTE_KEYS = [
  "minimal",
  "oversize",
  "entallado",
  "denim",
  "fiesta",
  "oficina",
  "comodo",
  "estampado",
  "basico",
  "casual",
];

let cached: CohortMember[] | null = null;

export function getCohort(): CohortMember[] {
  if (cached) return cached;
  const rnd = mulberry32(SEED);
  const members: CohortMember[] = [];

  for (let i = 0; i < COHORT_SIZE; i++) {
    const height = Math.round(Math.min(186, Math.max(146, normal(rnd, 162, 6.4))));
    // IMC lognormal: cola derecha larga, que es como se ve una base real.
    const imc = Math.min(44, Math.max(17, Math.exp(normal(rnd, Math.log(25.2), 0.2))));
    const weight = Math.round(imc * (height / 100) ** 2 * 10) / 10;
    const base = estimateMeasurements(height, weight);

    members.push({
      measurements: {
        height,
        weight,
        bust: Math.round((base.bust + normal(rnd, 0, 3.2)) * 10) / 10,
        waist: Math.round((base.waist + normal(rnd, 0, 3.0)) * 10) / 10,
        hip: Math.round((base.hip + normal(rnd, 0, 3.4)) * 10) / 10,
      },
      preferences: {
        bust: PREFS[Math.floor(rnd() * 3)],
        waist: PREFS[Math.floor(rnd() * 3)],
        hip: PREFS[Math.floor(rnd() * 3)],
      },
      taste: new Map(TASTE_KEYS.map((k) => [k, rnd()])),
      pickiness: 0.25 + rnd() * 0.5,
    });
  }

  cached = members;
  return members;
}

/* ------------------------------------------------------------------ */
/* Analisis                                                            */
/* ------------------------------------------------------------------ */

export interface ProductInsight {
  product: Product;
  /** % de la audiencia que se la probaria. */
  tryRate: number;
  /** % sin ningun talle disponible que le sirva. */
  excluded: number;
  /** Motivos de descarte, en % sobre los descartes. */
  reasons: { reason: RejectReason; share: number }[];
  /** Demanda de talles entre quienes se la probarian. */
  sizeDemand: { size: string; share: number; available: boolean }[];
  /** Zona del cuerpo que mas problemas da en esta prenda. */
  worstZone: FitZone | null;
  medianScore: number;
}

export interface CurveGap {
  chartId: string;
  brandName: string;
  zone: FitZone;
  /** Limite superior de medida corporal que cubre el talle mas grande. */
  coversUpTo: number;
  /** % de la audiencia por encima de ese limite. */
  aboveShare: number;
  coversFrom: number;
  belowShare: number;
  largestSize: string;
}

export interface AudienceStats {
  size: number;
  buckets: Record<"height" | "bust" | "waist" | "hip", { label: string; count: number }[]>;
  medians: Record<"height" | "bust" | "waist" | "hip", number>;
}

const REASON_POOL: RejectReason[] = [
  "no-es-mi-estilo",
  "el-precio",
  "el-color",
  "el-largo",
  "el-escote",
  "ya-tengo-algo-asi",
];

export function analyzeProduct(product: Product): ProductInsight {
  const cohort = getCohort();
  const chart = getChartById(product.sizeChartId);
  const brand: Brand | undefined = getBrand(product.brandId);
  if (!chart || !brand) {
    return {
      product,
      tryRate: 0,
      excluded: 0,
      reasons: [],
      sizeDemand: [],
      worstZone: null,
      medianScore: 0,
    };
  }

  const rnd = mulberry32(hash(product.id));
  const scores: number[] = [];
  const sizeCounts = new Map<string, number>();
  const reasonCounts = new Map<RejectReason, number>();
  const zoneProblems = new Map<FitZone, number>();
  let tries = 0;
  let excluded = 0;

  for (const member of cohort) {
    const result = evaluateFit({
      measurements: member.measurements,
      preferences: member.preferences,
      product,
      chart,
      brand,
      calibrationStrength: 0.6,
    });

    const best = result.recommended;
    const score = best?.score ?? 0;
    scores.push(score);
    if (!best || score < 45) excluded++;

    for (const z of best?.zones ?? []) {
      if (z.verdict === "aprieta" || z.verdict === "muy-holgado") {
        zoneProblems.set(z.zone, (zoneProblems.get(z.zone) ?? 0) + 1);
      }
    }

    // Intencion de prueba: el calce pesa, pero el gusto pesa mas.
    const affinity = styleAffinity(member, product);
    const p = 0.06 + 0.42 * (score / 100) + 0.44 * affinity - 0.18 * member.pickiness;

    if (rnd() < p) {
      tries++;
      if (best) sizeCounts.set(best.size, (sizeCounts.get(best.size) ?? 0) + 1);
    } else {
      // El motivo depende de por que fallo: si no entra, es el calce.
      const reason: RejectReason =
        score < 55 && rnd() < 0.72
          ? "el-calce"
          : affinity < 0.35 && rnd() < 0.6
            ? "no-es-mi-estilo"
            : REASON_POOL[Math.floor(rnd() * REASON_POOL.length)];
      reasonCounts.set(reason, (reasonCounts.get(reason) ?? 0) + 1);
    }
  }

  const rejects = cohort.length - tries;
  const sortedScores = [...scores].sort((a, b) => a - b);

  return {
    product,
    tryRate: Math.round((tries / cohort.length) * 100),
    excluded: Math.round((excluded / cohort.length) * 100),
    medianScore: sortedScores[Math.floor(sortedScores.length / 2)] ?? 0,
    reasons: [...reasonCounts.entries()]
      .map(([reason, count]) => ({ reason, share: Math.round((count / Math.max(rejects, 1)) * 100) }))
      .sort((a, b) => b.share - a.share)
      .slice(0, 4),
    sizeDemand: [...sizeCounts.entries()]
      .map(([size, count]) => ({
        size,
        share: Math.round((count / Math.max(tries, 1)) * 100),
        available: product.availableSizes.includes(size),
      }))
      .sort((a, b) => chartOrder(chart, a.size) - chartOrder(chart, b.size)),
    worstZone:
      [...zoneProblems.entries()].sort((a, b) => b[1] - a[1])[0]?.[0] ?? null,
  };
}

function chartOrder(chart: SizeChart, size: string): number {
  return chart.rows.findIndex((r) => r.label === size);
}

function styleAffinity(member: CohortMember, product: Product): number {
  const keys = [...product.keywords, product.cut, product.category];
  const values = keys.map((k) => member.taste.get(k)).filter((v): v is number => v !== undefined);
  if (values.length === 0) return 0.5;
  return values.reduce((a, b) => a + b, 0) / values.length;
}

function hash(s: string): number {
  let h = 2166136261;
  for (let i = 0; i < s.length; i++) {
    h ^= s.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

/**
 * Huecos de curva: cuanta gente de la audiencia queda arriba o abajo del rango
 * que la marca fabrica. Es el insight que ninguna marca tiene, porque en su
 * propio ecommerce esa gente simplemente no compra y no deja rastro.
 */
export function curveGaps(chartId: string): CurveGap[] {
  const chart = getChartById(chartId);
  const brand = chart ? getBrand(chart.brandId) : undefined;
  if (!chart || !brand) return [];

  const cohort = getCohort();
  const gaps: CurveGap[] = [];
  const zones: FitZone[] = ["bust", "waist", "hip"];

  for (const zone of zones) {
    const rowsWithZone = chart.rows.filter((r) => r.ranges[zone]);
    if (rowsWithZone.length === 0) continue;

    const largest = rowsWithZone[rowsWithZone.length - 1];
    const smallest = rowsWithZone[0];
    const upper = largest.ranges[zone]![1] - brand.vanitySizingBiasCm;
    const lower = smallest.ranges[zone]![0] - brand.vanitySizingBiasCm;

    let above = 0;
    let below = 0;
    for (const m of cohort) {
      const v = m.measurements[zone];
      if (typeof v !== "number") continue;
      if (v > upper) above++;
      if (v < lower) below++;
    }

    gaps.push({
      chartId,
      brandName: brand.name,
      zone,
      coversUpTo: Math.round(upper),
      aboveShare: Math.round((above / cohort.length) * 100),
      coversFrom: Math.round(lower),
      belowShare: Math.round((below / cohort.length) * 100),
      largestSize: largest.label,
    });
  }

  return gaps.sort((a, b) => b.aboveShare - a.aboveShare);
}

const BUCKET_DEFS = {
  height: { min: 145, max: 185, step: 5 },
  bust: { min: 75, max: 125, step: 6 },
  waist: { min: 58, max: 118, step: 7 },
  hip: { min: 82, max: 137, step: 7 },
} as const;

export function audienceStats(): AudienceStats {
  const cohort = getCohort();
  const buckets = {} as AudienceStats["buckets"];
  const medians = {} as AudienceStats["medians"];

  for (const key of ["height", "bust", "waist", "hip"] as const) {
    const { min, max, step } = BUCKET_DEFS[key];
    const counts: { label: string; count: number }[] = [];
    for (let lo = min; lo < max; lo += step) {
      counts.push({ label: `${lo}–${lo + step}`, count: 0 });
    }

    const values: number[] = [];
    for (const m of cohort) {
      const v = m.measurements[key];
      if (typeof v !== "number") continue;
      values.push(v);
      const idx = Math.min(counts.length - 1, Math.max(0, Math.floor((v - min) / step)));
      counts[idx].count++;
    }

    values.sort((a, b) => a - b);
    buckets[key] = counts;
    medians[key] = Math.round(values[Math.floor(values.length / 2)] ?? 0);
  }

  return { size: cohort.length, buckets, medians };
}
