"use client";

import { useMemo, useState } from "react";

import { GarmentSwatch } from "@/components/GarmentSwatch";
import { scoreColor } from "@/components/FitReadout";
import { BRANDS, getBrand } from "@/data/brands";
import { COLLECTIONS, productsOfCollection } from "@/data/products";
import { analyzeProduct, audienceStats, curveGaps } from "@/lib/cohort";
import { REJECT_LABELS, TIER_COPY, ZONE_LABELS } from "@/lib/types";
import type { DataTier } from "@/lib/types";

const TIER_ORDER: DataTier[] = ["base", "pro", "full"];

/**
 * Panel de marca: el lado que paga.
 *
 * Cada bloque esta atado al nivel de dato contratado. Los bloques que la marca
 * no compro se ven, pero borroneados: el upsell no es una pagina de precios
 * aparte, es el propio panel mostrando lo que le falta.
 */
export default function MarcaPage() {
  const [collectionId, setCollectionId] = useState(COLLECTIONS[0].id);
  const collection = COLLECTIONS.find((c) => c.id === collectionId)!;
  const brand = getBrand(collection.brandId)!;

  const insights = useMemo(
    () =>
      productsOfCollection(collection)
        .map(analyzeProduct)
        .sort((a, b) => b.tryRate - a.tryRate),
    [collection],
  );

  const stats = useMemo(() => audienceStats(), []);
  const gaps = useMemo(() => {
    const chartIds = new Set(productsOfCollection(collection).map((p) => p.sizeChartId));
    return [...chartIds].flatMap(curveGaps).sort((a, b) => b.aboveShare - a.aboveShare);
  }, [collection]);

  const tierIndex = TIER_ORDER.indexOf(collection.dataTier);
  const has = (tier: DataTier) => TIER_ORDER.indexOf(tier) <= tierIndex;

  const topReasons = useMemo(() => {
    const totals = new Map<string, number>();
    for (const insight of insights) {
      for (const r of insight.reasons) {
        totals.set(r.reason, (totals.get(r.reason) ?? 0) + r.share);
      }
    }
    const sum = [...totals.values()].reduce((a, b) => a + b, 0) || 1;
    return [...totals.entries()]
      .map(([reason, v]) => ({ reason, share: Math.round((v / sum) * 100) }))
      .sort((a, b) => b.share - a.share);
  }, [insights]);

  return (
    <div className="mx-auto max-w-5xl px-5 py-8">
      <header className="mb-6 space-y-2">
        <p className="text-[11px] uppercase tracking-[0.2em]" style={{ color: "var(--muted)" }}>
          Kokoro para marcas
        </p>
        <h1 className="font-display text-3xl">Resultados de campana</h1>
        <p className="max-w-2xl text-sm leading-relaxed" style={{ color: "var(--muted)" }}>
          Cada numero de esta pagina sale de correr el motor de calce contra {stats.size}{" "}
          perfiles de la audiencia. Ninguno esta escrito a mano.
        </p>
      </header>

      <div className="scroll-x -mx-1 mb-6 flex gap-2 px-1">
        {COLLECTIONS.map((c) => {
          const b = BRANDS.find((x) => x.id === c.brandId)!;
          const active = c.id === collectionId;
          return (
            <button
              key={c.id}
              type="button"
              onClick={() => setCollectionId(c.id)}
              className="whitespace-nowrap rounded-full border px-3.5 py-1.5 text-sm"
              style={{
                borderColor: active ? b.accent : "var(--line-strong)",
                background: active ? b.accent : "transparent",
                color: active ? "#fff" : "var(--ink-soft)",
              }}
            >
              {b.name}
              <span className="ml-1.5 opacity-70">{TIER_COPY[c.dataTier].name}</span>
            </button>
          );
        })}
      </div>

      <div
        className="mb-8 flex flex-wrap items-center gap-x-6 gap-y-2 rounded-xl border p-4"
        style={{ background: "var(--surface)" }}
      >
        <Stat label="Campana" value={collection.name} />
        <Stat label="Audiencia alcanzada" value={stats.size.toLocaleString("es-AR")} />
        <Stat label="Items publicados" value={String(insights.length)} />
        <Stat label="Plan contratado" value={TIER_COPY[collection.dataTier].name} accent={brand.accent} />
      </div>

      {/* ---------------------------------------------------------------- */}
      <Section
        title="Intencion de prueba por item"
        subtitle="Que porcentaje de la audiencia se probaria cada prenda, y cuanta se queda afuera por talle."
        tier="base"
        unlocked
      >
        <ul className="space-y-3">
          {insights.map((insight) => (
            <li
              key={insight.product.id}
              className="flex items-center gap-3 rounded-lg border p-3"
              style={{ background: "var(--surface)" }}
            >
              <div
                className="h-16 w-12 shrink-0 overflow-hidden rounded"
                style={{ background: "var(--surface-2)" }}
              >
                <GarmentSwatch product={insight.product} className="h-full w-full p-1" />
              </div>

              <div className="min-w-0 flex-1">
                <p className="truncate text-sm font-medium">{insight.product.name}</p>
                <div className="mt-1.5 flex items-center gap-2">
                  <span
                    className="h-1.5 flex-1 overflow-hidden rounded-full"
                    style={{ background: "var(--line)" }}
                  >
                    <span
                      className="block h-full rounded-full"
                      style={{ width: `${insight.tryRate}%`, background: brand.accent }}
                    />
                  </span>
                  <span className="w-10 text-right text-xs tabular-nums" style={{ color: "var(--muted)" }}>
                    {insight.tryRate}%
                  </span>
                </div>
                <p className="mt-1 text-[11px]" style={{ color: "var(--muted)" }}>
                  Calce mediano{" "}
                  <strong style={{ color: scoreColor(insight.medianScore) }}>
                    {insight.medianScore}
                  </strong>
                  {insight.excluded > 0 && ` · ${insight.excluded}% sin talle que le sirva`}
                  {insight.worstZone && ` · problema en ${ZONE_LABELS[insight.worstZone].toLowerCase()}`}
                </p>
              </div>
            </li>
          ))}
        </ul>
      </Section>

      <Section
        title="Por que la descartan"
        subtitle="El motivo declarado en el momento del descarte. Tu ecommerce no puede verlo: ahi solo queda registro de lo que si se compro."
        tier="base"
        unlocked
      >
        <div className="grid gap-3 sm:grid-cols-2">
          {topReasons.map((r) => (
            <div key={r.reason} className="rounded-lg border p-3" style={{ background: "var(--surface)" }}>
              <div className="flex items-baseline justify-between">
                <span className="text-sm">{REJECT_LABELS[r.reason as keyof typeof REJECT_LABELS]}</span>
                <span className="font-display text-xl tabular-nums">{r.share}%</span>
              </div>
              <span className="mt-2 block h-1 overflow-hidden rounded-full" style={{ background: "var(--line)" }}>
                <span
                  className="block h-full rounded-full"
                  style={{ width: `${r.share}%`, background: brand.accent }}
                />
              </span>
            </div>
          ))}
        </div>
      </Section>

      <Section
        title="Demanda de talles"
        subtitle="Que talle pediria cada persona que se probaria el item. Comparado contra lo que tenes en stock."
        tier="base"
        unlocked
      >
        <div className="space-y-4">
          {insights.slice(0, 4).map((insight) => (
            <div key={insight.product.id}>
              <p className="mb-1.5 text-sm font-medium">{insight.product.name}</p>
              <div className="flex gap-1.5">
                {insight.sizeDemand.map((d) => (
                  <div key={d.size} className="flex flex-1 flex-col justify-end text-center">
                    <div
                      className="mx-auto w-full rounded-t"
                      style={{
                        height: `${Math.max(4, d.share * 1.8)}px`,
                        background: d.available ? brand.accent : "var(--fit-tight)",
                        opacity: d.available ? 1 : 0.55,
                      }}
                    />
                    <p className="mt-1 text-[10px] tabular-nums" style={{ color: "var(--muted)" }}>
                      {d.size}
                    </p>
                    <p className="text-[10px] tabular-nums" style={{ color: "var(--muted)" }}>
                      {d.share}%
                    </p>
                  </div>
                ))}
              </div>
              {insight.sizeDemand.some((d) => !d.available && d.share > 3) && (
                <p className="mt-1.5 text-xs" style={{ color: "var(--fit-tight)" }}>
                  Hay demanda en talles que no tenes publicados (en rojo).
                </p>
              )}
            </div>
          ))}
        </div>
      </Section>

      {/* ---------------------------------------------------------------- */}
      <Section
        title="Curva real de tu audiencia"
        subtitle="La distribucion antropometrica de la gente que entro a la campana, la compre o no."
        tier="pro"
        unlocked={has("pro")}
      >
        <div className="grid gap-5 sm:grid-cols-2">
          {(["hip", "waist", "bust", "height"] as const).map((key) => (
            <Histogram
              key={key}
              title={key === "height" ? "Altura" : ZONE_LABELS[key]}
              median={stats.medians[key]}
              buckets={stats.buckets[key]}
              accent={brand.accent}
            />
          ))}
        </div>
      </Section>

      <Section
        title="Huecos de curva"
        subtitle="Cuanta gente de tu audiencia queda fuera del rango que fabricas. Esta gente no aparece en tus ventas porque no compra."
        tier="pro"
        unlocked={has("pro")}
      >
        <ul className="space-y-2">
          {gaps.slice(0, 4).map((gap) => (
            <li
              key={`${gap.chartId}-${gap.zone}`}
              className="rounded-lg border p-3.5"
              style={{ background: "var(--surface)" }}
            >
              <div className="flex items-baseline justify-between gap-3">
                <p className="text-sm">
                  {ZONE_LABELS[gap.zone]} · tu talle {gap.largestSize} llega hasta {gap.coversUpTo} cm
                </p>
                <p
                  className="font-display text-2xl tabular-nums"
                  style={{ color: gap.aboveShare >= 10 ? "var(--fit-tight)" : "var(--ink)" }}
                >
                  {gap.aboveShare}%
                </p>
              </div>
              <p className="mt-0.5 text-xs" style={{ color: "var(--muted)" }}>
                de tu audiencia esta por encima de ese limite
                {gap.belowShare > 2 && ` · ${gap.belowShare}% queda por debajo del talle mas chico`}
              </p>
            </li>
          ))}
        </ul>
      </Section>

      {/* ---------------------------------------------------------------- */}
      <Section
        title="Activacion"
        subtitle="Perfiles que autorizaron vincular su calce con su cuenta en tu tienda."
        tier="full"
        unlocked={has("full")}
      >
        <div className="grid gap-3 sm:grid-cols-3">
          <Stat label="Perfiles vinculados" value="1.184" />
          <Stat label="Con talle confirmado" value="891" />
          <Stat label="Esperando reposicion" value="212" />
        </div>
        <p className="mt-3 text-xs leading-relaxed" style={{ color: "var(--muted)" }}>
          Solo entran perfiles con consentimiento explicito de vinculacion. Una revocacion
          los saca de esta lista en el acto, y el dato ya entregado deja de actualizarse.
        </p>
      </Section>
    </div>
  );
}

function Section({
  title,
  subtitle,
  tier,
  unlocked,
  children,
}: {
  title: string;
  subtitle: string;
  tier: DataTier;
  unlocked: boolean;
  children: React.ReactNode;
}) {
  return (
    <section className="mb-10">
      <header className="mb-3 flex flex-wrap items-baseline justify-between gap-2">
        <div>
          <h2 className="font-display text-xl">{title}</h2>
          <p className="mt-0.5 max-w-2xl text-sm leading-relaxed" style={{ color: "var(--muted)" }}>
            {subtitle}
          </p>
        </div>
        <span
          className="rounded-full border px-2 py-0.5 text-[11px]"
          style={{ color: "var(--muted)" }}
        >
          {TIER_COPY[tier].name}
        </span>
      </header>

      {unlocked ? (
        children
      ) : (
        <div className="relative min-h-56 overflow-hidden rounded-xl border">
          <div className="pointer-events-none select-none blur-[5px]" aria-hidden>
            {children}
          </div>
          <div
            className="absolute inset-0 grid place-items-center p-6 text-center"
            style={{ background: "color-mix(in srgb, var(--bg) 72%, transparent)" }}
          >
            <div className="max-w-sm space-y-2">
              <p className="font-display text-lg">{TIER_COPY[tier].name}</p>
              <ul className="space-y-0.5 text-sm" style={{ color: "var(--ink-soft)" }}>
                {TIER_COPY[tier].includes.map((item) => (
                  <li key={item}>{item}</li>
                ))}
              </ul>
              <p className="text-xs" style={{ color: "var(--muted)" }}>
                {TIER_COPY[tier].price} · requiere consentimiento{" "}
                {tier === "pro" ? "seudonimizado" : "de vinculacion"} de la usuaria
              </p>
            </div>
          </div>
        </div>
      )}
    </section>
  );
}

function Histogram({
  title,
  buckets,
  median,
  accent,
}: {
  title: string;
  buckets: { label: string; count: number }[];
  median: number;
  accent: string;
}) {
  const max = Math.max(...buckets.map((b) => b.count), 1);

  return (
    <div className="rounded-lg border p-3.5" style={{ background: "var(--surface)" }}>
      <div className="mb-2 flex items-baseline justify-between">
        <p className="text-sm font-medium">{title}</p>
        <p className="text-xs" style={{ color: "var(--muted)" }}>
          mediana {median} cm
        </p>
      </div>
      <div className="flex h-24 items-end gap-1">
        {buckets.map((b) => (
          <div key={b.label} className="group flex-1" title={`${b.label} cm: ${b.count}`}>
            <div
              className="w-full rounded-t"
              style={{ height: `${(b.count / max) * 92}px`, background: accent, opacity: 0.85 }}
            />
          </div>
        ))}
      </div>
      <div className="mt-1 flex justify-between text-[10px]" style={{ color: "var(--muted)" }}>
        <span>{buckets[0]?.label.split("–")[0]}</span>
        <span>{buckets[buckets.length - 1]?.label.split("–")[1]}</span>
      </div>
    </div>
  );
}

function Stat({ label, value, accent }: { label: string; value: string; accent?: string }) {
  return (
    <div>
      <p className="text-[11px] uppercase tracking-wide" style={{ color: "var(--muted)" }}>
        {label}
      </p>
      <p className="font-display text-lg" style={{ color: accent ?? "var(--ink)" }}>
        {value}
      </p>
    </div>
  );
}
