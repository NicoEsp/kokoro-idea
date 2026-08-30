"use client";

import Link from "next/link";
import { useState } from "react";

import { ExtensionPanel } from "@/components/ExtensionPanel";
import { GarmentSwatch } from "@/components/GarmentSwatch";
import { getBrand, getChartById } from "@/data/brands";
import { formatArs } from "@/lib/format";
import { CATEGORY_LABELS, ZONE_LABELS } from "@/lib/types";
import type { Product } from "@/lib/types";

/**
 * Ficha de producto de la tienda. Es a proposito una PDP comun y corriente,
 * con la tabla de talles cruda que publica la marca: el contraste entre esa
 * tabla y el panel de Kokoro encima es todo el argumento del producto.
 */
export function ProductDetail({ product }: { product: Product }) {
  const brand = getBrand(product.brandId)!;
  const chart = getChartById(product.sizeChartId)!;
  const [color, setColor] = useState(product.colors[0]);
  const [size, setSize] = useState<string | null>(null);
  const [showChart, setShowChart] = useState(false);

  const zones = Array.from(
    new Set(chart.rows.flatMap((r) => Object.keys(r.ranges))),
  ) as (keyof typeof ZONE_LABELS)[];

  return (
    <div className="pb-32 sm:pb-10">
      <div className="border-b" style={{ background: "var(--surface)" }}>
        <div className="mx-auto max-w-5xl px-5 py-3 text-sm">
          <Link href="/tienda" style={{ color: "var(--muted)" }}>
            &larr; {brand.name}
          </Link>
        </div>
      </div>

      <div className="mx-auto grid max-w-5xl gap-8 px-5 py-8 md:grid-cols-2">
        <div
          className="aspect-[3/4] overflow-hidden rounded-xl border"
          style={{ background: "var(--surface-2)" }}
        >
          <GarmentSwatch product={product} colorHex={color.hex} className="h-full w-full p-8" />
        </div>

        <div className="space-y-5">
          <div className="space-y-1">
            <p className="text-[11px] uppercase tracking-[0.2em]" style={{ color: "var(--muted)" }}>
              {brand.name} · {CATEGORY_LABELS[product.category]}
            </p>
            <h1 className="font-display text-3xl leading-tight">{product.name}</h1>
            <p className="font-display text-2xl">{formatArs(product.priceArs)}</p>
          </div>

          <p className="text-sm leading-relaxed" style={{ color: "var(--ink-soft)" }}>
            {product.description}
          </p>

          <div className="space-y-2">
            <p className="text-xs font-medium uppercase tracking-wide" style={{ color: "var(--muted)" }}>
              Color: {color.name}
            </p>
            <div className="flex gap-2">
              {product.colors.map((c) => (
                <button
                  key={c.name}
                  type="button"
                  onClick={() => setColor(c)}
                  aria-label={c.name}
                  className="h-8 w-8 rounded-full border-2 transition-transform"
                  style={{
                    background: c.hex,
                    borderColor: c.name === color.name ? "var(--ink)" : "var(--line-strong)",
                    transform: c.name === color.name ? "scale(1.08)" : "none",
                  }}
                />
              ))}
            </div>
          </div>

          <div className="space-y-2">
            <p className="text-xs font-medium uppercase tracking-wide" style={{ color: "var(--muted)" }}>
              Talle
            </p>
            <div className="flex flex-wrap gap-2">
              {chart.rows.map((row) => {
                const available = product.availableSizes.includes(row.label);
                return (
                  <button
                    key={row.label}
                    type="button"
                    disabled={!available}
                    onClick={() => setSize(row.label)}
                    className="min-w-11 rounded-lg border px-3 py-2 text-sm disabled:cursor-not-allowed disabled:opacity-35"
                    style={{
                      borderColor: size === row.label ? "var(--ink)" : "var(--line-strong)",
                      background: size === row.label ? "var(--ink)" : "transparent",
                      color: size === row.label ? "var(--bg)" : "var(--ink)",
                    }}
                  >
                    {row.label}
                  </button>
                );
              })}
            </div>
          </div>

          <button
            type="button"
            className="w-full rounded-lg py-3 text-sm font-semibold"
            style={{ background: brand.accent, color: "#fff" }}
          >
            Agregar al carrito
          </button>

          <div className="space-y-2 border-t pt-4 text-sm">
            <Row label="Tela" value={product.fabric} />
            <Row label="Corte" value={product.cut} />
            <Row
              label="Elastano"
              value={product.stretch === 0 ? "sin elastano" : `${Math.round(product.stretch * 100)}%`}
            />
            <button
              type="button"
              onClick={() => setShowChart((v) => !v)}
              className="text-sm underline underline-offset-4"
              style={{ color: "var(--muted)" }}
            >
              {showChart ? "Ocultar" : "Ver"} tabla de talles
            </button>
          </div>

          {showChart && (
            <div className="scroll-x rounded-lg border">
              <table className="w-full min-w-[380px] text-left text-sm">
                <thead>
                  <tr style={{ background: "var(--surface-2)" }}>
                    <th className="px-3 py-2 font-medium">Talle</th>
                    {zones.map((z) => (
                      <th key={z} className="px-3 py-2 font-medium">
                        {ZONE_LABELS[z]}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {chart.rows.map((row) => (
                    <tr key={row.label} className="border-t">
                      <td className="px-3 py-2 font-semibold">{row.label}</td>
                      {zones.map((z) => {
                        const r = row.ranges[z];
                        return (
                          <td key={z} className="px-3 py-2 tabular-nums" style={{ color: "var(--muted)" }}>
                            {r ? `${r[0]}–${r[1]}` : "—"}
                          </td>
                        );
                      })}
                    </tr>
                  ))}
                </tbody>
              </table>
              <p className="px-3 py-2 text-xs" style={{ color: "var(--muted)" }}>
                Medidas del cuerpo en cm. Esto es todo lo que te da la tienda hoy.
              </p>
            </div>
          )}
        </div>
      </div>

      <ExtensionPanel product={product} />
    </div>
  );
}

function Row({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex justify-between gap-4">
      <span style={{ color: "var(--muted)" }}>{label}</span>
      <span className="text-right">{value}</span>
    </div>
  );
}
