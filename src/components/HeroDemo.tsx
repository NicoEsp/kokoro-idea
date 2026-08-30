"use client";

import { useMemo, useState } from "react";

import { Avatar } from "@/components/Avatar";
import { ScoreRing, ZoneChips } from "@/components/FitReadout";
import { getBrand, getChartById } from "@/data/brands";
import { getProduct } from "@/data/products";
import { evaluateFit, fitLabel } from "@/lib/fit-engine";
import type { BodyMeasurements } from "@/lib/types";

/**
 * Demo del hero: dos deslizadores y el avatar se transforma en vivo, con el
 * mapa de calce recalculandose. Es la forma mas corta de explicar el producto:
 * no hay que leer nada, se ve.
 */
export function HeroDemo() {
  const [height, setHeight] = useState(165);
  const [hip, setHip] = useState(98);

  const product = getProduct("vb-slip-midi")!;
  const chart = getChartById(product.sizeChartId)!;
  const brand = getBrand(product.brandId)!;

  const measurements: BodyMeasurements = useMemo(
    () => ({
      height,
      bust: Math.round((hip - 8) * 10) / 10,
      waist: Math.round((hip - 26) * 10) / 10,
      hip,
    }),
    [height, hip],
  );

  const result = useMemo(
    () =>
      evaluateFit({
        measurements,
        preferences: {},
        product,
        chart,
        brand,
        calibrationStrength: 0.7,
      }),
    [measurements, product, chart, brand],
  );

  const fit = result.recommended;

  return (
    <div
      className="rounded-2xl border p-5"
      style={{ background: "var(--surface)", boxShadow: "var(--shadow-md)" }}
    >
      <div className="flex items-start gap-4">
        <div className="w-[132px] shrink-0 sm:w-[150px]">
          <Avatar measurements={measurements} product={product} fit={fit} showFitMap />
        </div>

        <div className="min-w-0 flex-1 space-y-4">
          <div>
            <p className="text-[11px] uppercase tracking-[0.18em]" style={{ color: "var(--muted)" }}>
              {brand.name}
            </p>
            <p className="font-display text-lg leading-tight">{product.name}</p>
          </div>

          {fit && (
            <div className="space-y-2.5">
              <div className="flex items-center gap-3">
                <ScoreRing score={fit.score} size={56} />
                <div>
                  <p className="text-sm font-semibold">{fitLabel(fit)}</p>
                  <p className="text-xs" style={{ color: "var(--muted)" }}>
                    Talle <strong style={{ color: "var(--ink)" }}>{fit.size}</strong>
                  </p>
                </div>
              </div>
              <ZoneChips fit={fit} />
            </div>
          )}

          <div className="space-y-3">
            <Slider label="Altura" value={height} min={148} max={188} unit="cm" onChange={setHeight} />
            <Slider label="Cadera" value={hip} min={84} max={130} unit="cm" onChange={setHip} />
          </div>
        </div>
      </div>

      <p className="mt-4 border-t pt-3 text-xs leading-relaxed" style={{ color: "var(--muted)" }}>
        Movelos. El avatar, el talle recomendado y el mapa de calce se recalculan contra la
        tabla real de la marca.
      </p>
    </div>
  );
}

function Slider({
  label,
  value,
  min,
  max,
  unit,
  onChange,
}: {
  label: string;
  value: number;
  min: number;
  max: number;
  unit: string;
  onChange: (v: number) => void;
}) {
  return (
    <label className="block space-y-1">
      <span className="flex items-baseline justify-between text-xs">
        <span style={{ color: "var(--muted)" }}>{label}</span>
        <span className="tabular-nums">
          {value} {unit}
        </span>
      </span>
      <input
        type="range"
        min={min}
        max={max}
        value={value}
        onChange={(e) => onChange(Number(e.target.value))}
        className="w-full"
        style={{ accentColor: "var(--accent)" }}
      />
    </label>
  );
}
