"use client";

import Link from "next/link";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";

import { Avatar } from "@/components/Avatar";
import { GarmentSwatch } from "@/components/GarmentSwatch";
import { ScoreRing, ZoneChips, scoreColor } from "@/components/FitReadout";
import { BRANDS, getBrand } from "@/data/brands";
import { COLLECTIONS, productsOfCollection } from "@/data/products";
import { formatArs } from "@/lib/format";
import { fitLabel } from "@/lib/fit-engine";
import { useStore } from "@/lib/store";
import { CONSENT_COPY, REJECT_LABELS } from "@/lib/types";
import type { Product, RejectReason } from "@/lib/types";

const REASONS = Object.keys(REJECT_LABELS) as RejectReason[];

/**
 * El probador.
 *
 * Es la mecanica central del producto: una prenda por vez, puesta en el avatar
 * de la usuaria, y una sola decision. El dato que importa no es el "me gusta":
 * es el motivo del descarte, que ninguna marca puede sacar de su propio
 * ecommerce porque ahi solo ve lo que si se compro.
 */
export default function JugarPage() {
  const { profile, calibration, fitFor, swipes, recordSwipe, hydrated } = useStore();
  const [collectionId, setCollectionId] = useState(COLLECTIONS[0].id);
  const [rejecting, setRejecting] = useState(false);
  const [drag, setDrag] = useState(0);
  const startX = useRef<number | null>(null);
  const captured = useRef(false);

  const collection = COLLECTIONS.find((c) => c.id === collectionId)!;
  const brand = getBrand(collection.brandId)!;
  const deck = useMemo(() => productsOfCollection(collection), [collection]);

  const seen = useMemo(() => new Set(swipes.map((s) => s.productId)), [swipes]);
  const pending = deck.filter((p) => !seen.has(p.id));
  const current = pending[0] ?? null;
  const done = deck.length - pending.length;

  const fit = current ? fitFor(current) : null;
  const recommended = fit?.recommended ?? null;

  const decide = useCallback(
    (decision: "probaria" | "descarto", reason?: RejectReason) => {
      if (!current) return;
      recordSwipe(current, decision, reason);
      setRejecting(false);
      setDrag(0);
    },
    [current, recordSwipe],
  );

  useEffect(() => {
    function onKey(e: KeyboardEvent) {
      if (rejecting || !current) return;
      if (e.key === "ArrowRight") decide("probaria");
      if (e.key === "ArrowLeft") setRejecting(true);
    }
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [decide, rejecting, current]);

  if (!hydrated) return <Placeholder />;

  if (!profile || !calibration) {
    return (
      <div className="mx-auto max-w-md px-5 py-20 text-center">
        <h1 className="font-display text-3xl">Primero, tu cuerpo</h1>
        <p className="mt-2 text-sm leading-relaxed" style={{ color: "var(--muted)" }}>
          El probador te muestra cada prenda puesta en un avatar con tus medidas. Sin
          perfil no hay a quien vestir.
        </p>
        <Link
          href="/onboarding"
          className="mt-6 inline-block rounded-full px-6 py-2.5 text-sm font-semibold"
          style={{ background: "var(--accent)", color: "var(--accent-ink)" }}
        >
          Armar mi perfil
        </Link>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-2xl px-5 py-6">
      <div className="scroll-x -mx-1 mb-4 flex gap-2 px-1">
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
              {b.name} · {c.name}
            </button>
          );
        })}
      </div>

      <div className="mb-4 flex items-center gap-3">
        <div className="h-1 flex-1 overflow-hidden rounded-full" style={{ background: "var(--line)" }}>
          <div
            className="h-full rounded-full transition-[width] duration-300"
            style={{ width: `${(done / deck.length) * 100}%`, background: brand.accent }}
          />
        </div>
        <span className="text-xs tabular-nums" style={{ color: "var(--muted)" }}>
          {done}/{deck.length}
        </span>
      </div>

      {current && recommended ? (
        <div
          className="rise select-none rounded-2xl border p-5"
          style={{
            background: "var(--surface)",
            boxShadow: "var(--shadow-md)",
            transform: `translateX(${drag}px) rotate(${drag * 0.035}deg)`,
            transition: startX.current === null ? "transform 0.25s ease" : "none",
          }}
          onPointerDown={(e) => {
            // Un arrastre que empieza sobre un boton no es un arrastre.
            if ((e.target as HTMLElement).closest("button")) return;
            startX.current = e.clientX;
          }}
          onPointerMove={(e) => {
            if (startX.current === null) return;
            const dx = e.clientX - startX.current;
            // La captura recien se toma cuando el dedo se movio de verdad:
            // tomarla en el pointerdown le roba el click a los botones de
            // adentro de la tarjeta, porque redirige tambien los eventos de
            // mouse de compatibilidad.
            if (!captured.current && Math.abs(dx) > 6) {
              e.currentTarget.setPointerCapture(e.pointerId);
              captured.current = true;
            }
            if (captured.current) setDrag(dx);
          }}
          onPointerUp={(e) => {
            if (captured.current) {
              e.currentTarget.releasePointerCapture(e.pointerId);
              captured.current = false;
              if (drag > 110) decide("probaria");
              else if (drag < -110) setRejecting(true);
            }
            startX.current = null;
            setDrag(0);
          }}
          onPointerCancel={() => {
            captured.current = false;
            startX.current = null;
            setDrag(0);
          }}
        >
          <div className="flex gap-4">
            <div className="w-[130px] shrink-0 sm:w-[160px]">
              <Avatar
                measurements={calibration.measurements}
                product={current}
                fit={recommended}
                showFitMap
              />
            </div>

            <div className="min-w-0 flex-1 space-y-3">
              <div>
                <p className="text-[11px] uppercase tracking-[0.18em]" style={{ color: "var(--muted)" }}>
                  {brand.name}
                </p>
                <h2 className="font-display text-xl leading-tight">{current.name}</h2>
                <p className="text-sm" style={{ color: "var(--muted)" }}>
                  {formatArs(current.priceArs)} · {current.fabric.toLowerCase()}
                </p>
              </div>

              <div className="flex items-center gap-3">
                <ScoreRing score={recommended.score} size={58} />
                <div>
                  <p className="text-sm font-semibold">{fitLabel(recommended)}</p>
                  <p className="text-xs" style={{ color: "var(--muted)" }}>
                    Tu talle: <strong style={{ color: "var(--ink)" }}>{recommended.size}</strong>
                  </p>
                </div>
              </div>

              <ZoneChips fit={recommended} />

              {fit && fit.notes.length > 0 && (
                <p className="text-xs leading-relaxed" style={{ color: "var(--ink-soft)" }}>
                  {fit.notes[0]}
                </p>
              )}
            </div>
          </div>

          {rejecting ? (
            <div className="fade mt-5 space-y-2.5 border-t pt-4">
              <p className="text-sm font-medium">Por que no?</p>
              <div className="flex flex-wrap gap-2">
                {REASONS.map((reason) => (
                  <button
                    key={reason}
                    type="button"
                    onClick={() => decide("descarto", reason)}
                    className="rounded-full border px-3 py-1.5 text-sm"
                    style={{ borderColor: "var(--line-strong)", color: "var(--ink-soft)" }}
                  >
                    {REJECT_LABELS[reason]}
                  </button>
                ))}
              </div>
              <button
                type="button"
                onClick={() => setRejecting(false)}
                className="text-xs underline underline-offset-4"
                style={{ color: "var(--muted)" }}
              >
                Volver
              </button>
            </div>
          ) : (
            <div className="mt-5 flex gap-3 border-t pt-4">
              <button
                type="button"
                onClick={() => setRejecting(true)}
                className="flex-1 rounded-full border py-2.5 text-sm font-medium"
                style={{ borderColor: "var(--line-strong)", color: "var(--ink-soft)" }}
              >
                Paso
              </button>
              <button
                type="button"
                onClick={() => decide("probaria")}
                className="flex-1 rounded-full py-2.5 text-sm font-semibold"
                style={{ background: "var(--accent)", color: "var(--accent-ink)" }}
              >
                Me la probaria
              </button>
            </div>
          )}

          <p className="mt-3 hidden text-center text-[11px] sm:block" style={{ color: "var(--muted)" }}>
            Arrastrá la tarjeta o usá las flechas del teclado
          </p>
        </div>
      ) : (
        <Summary collectionId={collectionId} />
      )}
    </div>
  );
}

function Summary({ collectionId }: { collectionId: string }) {
  const { swipes, profile, fitFor, clearSwipes } = useStore();
  const collection = COLLECTIONS.find((c) => c.id === collectionId)!;
  const deck = productsOfCollection(collection);
  const ids = new Set(deck.map((p) => p.id));

  const mine = swipes.filter((s) => ids.has(s.productId));
  const liked = mine.filter((s) => s.decision === "probaria");
  const rejected = mine.filter((s) => s.decision === "descarto");

  const reasonCounts = new Map<RejectReason, number>();
  for (const s of rejected) {
    if (!s.reason) continue;
    reasonCounts.set(s.reason, (reasonCounts.get(s.reason) ?? 0) + 1);
  }
  const topReasons = [...reasonCounts.entries()].sort((a, b) => b[1] - a[1]);

  return (
    <div className="rise space-y-6">
      <header className="space-y-1.5 text-center">
        <h1 className="font-display text-3xl">Listo</h1>
        <p className="text-sm" style={{ color: "var(--muted)" }}>
          Te probarias {liked.length} de {deck.length} prendas de {collection.name}.
        </p>
      </header>

      {liked.length > 0 && (
        <ul className="grid grid-cols-2 gap-4 sm:grid-cols-3">
          {liked.map((s) => {
            const product = deck.find((p) => p.id === s.productId)!;
            const fit = fitFor(product);
            return (
              <li key={s.productId}>
                <Link href={`/tienda/${product.id}`} className="block">
                  <div
                    className="aspect-[3/4] overflow-hidden rounded-lg border"
                    style={{ background: "var(--surface-2)" }}
                  >
                    <GarmentSwatch product={product} className="h-full w-full p-4" />
                  </div>
                  <p className="mt-1.5 text-sm leading-snug">{product.name}</p>
                  <p className="text-xs" style={{ color: scoreColor(s.fitScore) }}>
                    Talle {fit?.recommended?.size ?? s.recommendedSize} · calce {s.fitScore}
                  </p>
                </Link>
              </li>
            );
          })}
        </ul>
      )}

      {/* Transparencia: la usuaria ve exactamente que se lleva la marca. */}
      <section className="rounded-xl border p-5" style={{ background: "var(--surface)" }}>
        <h2 className="font-display text-lg">Lo que se lleva {getBrand(collection.brandId)!.name}</h2>
        <p className="mt-1 text-sm leading-relaxed" style={{ color: "var(--muted)" }}>
          {profile ? CONSENT_COPY[profile.consent].blurb : ""}
        </p>

        <dl className="mt-4 space-y-2 text-sm">
          <Line label="Prendas que te probarias" value={`${liked.length} de ${deck.length}`} />
          {topReasons.length > 0 && (
            <Line
              label="Principal motivo de descarte"
              value={`${REJECT_LABELS[topReasons[0][0]]} (${topReasons[0][1]})`}
            />
          )}
          {profile && profile.consent !== "agregado" && (
            <Line
              label="Tu curva"
              value={`${Math.round(profile.measurements.height)} cm · busto ${Math.round(profile.measurements.bust)} · cintura ${Math.round(profile.measurements.waist)} · cadera ${Math.round(profile.measurements.hip)}`}
            />
          )}
          {profile && profile.consent === "vinculado" && (
            <Line label="Identidad" value="Vinculada a tu cuenta en la tienda" />
          )}
        </dl>

        <p className="mt-4 text-xs leading-relaxed" style={{ color: "var(--muted)" }}>
          Cambiás el nivel cuando quieras desde Mi calce, y lo que ya se envió deja de
          actualizarse.
        </p>
      </section>

      <div className="flex flex-wrap justify-center gap-3">
        <Link
          href="/perfil"
          className="rounded-full px-5 py-2.5 text-sm font-semibold"
          style={{ background: "var(--accent)", color: "var(--accent-ink)" }}
        >
          Ver mi talle en cada marca
        </Link>
        <Link
          href="/marca"
          className="rounded-full border px-5 py-2.5 text-sm"
          style={{ borderColor: "var(--line-strong)", color: "var(--ink-soft)" }}
        >
          Ver el panel de la marca
        </Link>
        <button
          type="button"
          onClick={clearSwipes}
          className="rounded-full border px-5 py-2.5 text-sm"
          style={{ borderColor: "var(--line-strong)", color: "var(--muted)" }}
        >
          Empezar de nuevo
        </button>
      </div>
    </div>
  );
}

function Line({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex justify-between gap-4 border-b pb-2">
      <dt style={{ color: "var(--muted)" }}>{label}</dt>
      <dd className="text-right font-medium">{value}</dd>
    </div>
  );
}

function Placeholder() {
  return (
    <div className="mx-auto max-w-2xl px-5 py-20">
      <div className="h-64 animate-pulse rounded-2xl" style={{ background: "var(--surface-2)" }} />
    </div>
  );
}
