import type {
  BodyMeasurements,
  CalibrationEntry,
  FitZone,
  GarmentCategory,
  SizeChart,
} from "./types.ts";
import { clamp, round1 } from "./measurements.ts";

/**
 * Calibracion por talles conocidos.
 *
 * El problema: la gente se mide mal. Sobre la ropa, apretando la cinta, o de
 * memoria. El error tipico de auto-medicion en cintura son varios centimetros,
 * y varios centimetros son un talle entero.
 *
 * La solucion: no pedirle que se vuelva a medir, sino cruzar lo que declaro
 * contra los talles que ya usa y le quedan bien en marcas conocidas. Si dice
 * que tiene 72 de cintura pero usa un talle que esta pensado para 76, la
 * verdad esta en el medio y mas cerca del talle, porque el talle es evidencia
 * de comportamiento y la medida es evidencia de memoria.
 */

/** Cuanto movemos la medida declarada hacia la evidencia de los talles. */
const DAMPING = 0.45;

/** Tope de correccion por zona, para que una entrada mal cargada no rompa el perfil. */
const MAX_CORRECTION_CM = 6;

/**
 * Donde cae el cuerpo dentro del rango del talle segun como diga que le queda.
 * "Ajustado" implica que esta en el borde superior del rango, no en el centro.
 */
const FIT_POSITION: Record<CalibrationEntry["howItFits"], number> = {
  "me queda ajustado": 0.65,
  "me queda bien": 0,
  "me queda holgado": -0.65,
};

export interface ZoneAdjustment {
  zone: FitZone;
  declared: number;
  calibrated: number;
  deltaCm: number;
  /** Cuantas entradas de calibracion aportaron evidencia a esta zona. */
  evidenceCount: number;
}

export interface CalibrationResult {
  measurements: BodyMeasurements;
  adjustments: ZoneAdjustment[];
  /** 0..1. Cuanta evidencia de comportamiento tenemos sobre este cuerpo. */
  strength: number;
}

export type ChartLookup = (
  brandId: string,
  category: GarmentCategory,
) => SizeChart | undefined;

const CALIBRATABLE: FitZone[] = ["bust", "waist", "hip"];

export function calibrateProfile(
  declared: BodyMeasurements,
  entries: CalibrationEntry[],
  lookup: ChartLookup,
): CalibrationResult {
  const evidence = new Map<FitZone, number[]>();

  for (const entry of entries) {
    const chart = lookup(entry.referenceBrandId, entry.category);
    if (!chart) continue;
    const row = chart.rows.find((r) => r.label === entry.sizeLabel);
    if (!row) continue;

    for (const zone of CALIBRATABLE) {
      const range = row.ranges[zone];
      if (!range) continue;
      const center = (range[0] + range[1]) / 2;
      const halfSpan = (range[1] - range[0]) / 2;
      const implied = center + FIT_POSITION[entry.howItFits] * halfSpan;
      const list = evidence.get(zone) ?? [];
      list.push(implied);
      evidence.set(zone, list);
    }
  }

  const measurements: BodyMeasurements = { ...declared };
  const adjustments: ZoneAdjustment[] = [];

  for (const zone of CALIBRATABLE) {
    const list = evidence.get(zone);
    const declaredValue = declared[zone];
    if (!list || list.length === 0 || typeof declaredValue !== "number") continue;

    const impliedMean = list.reduce((a, b) => a + b, 0) / list.length;
    const rawDelta = (impliedMean - declaredValue) * DAMPING;
    const delta = clamp(rawDelta, -MAX_CORRECTION_CM, MAX_CORRECTION_CM);
    const calibrated = round1(declaredValue + delta);

    measurements[zone] = calibrated;
    if (Math.abs(delta) >= 0.5) {
      adjustments.push({
        zone,
        declared: declaredValue,
        calibrated,
        deltaCm: round1(delta),
        evidenceCount: list.length,
      });
    }
  }

  // La fuerza crece rapido con las primeras entradas y se aplana: la tercera
  // marca agrega mucho menos que la primera.
  const usable = entries.length;
  const strength = usable === 0 ? 0 : clamp(1 - Math.exp(-usable / 1.6), 0, 1);

  return { measurements, adjustments, strength: round1(strength * 100) / 100 };
}
