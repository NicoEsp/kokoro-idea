"use client";

import Link from "next/link";
import { useEffect, useState } from "react";

import { Avatar } from "@/components/Avatar";
import { ConfidenceBadge, FitNotes, ScoreRing, SizeLadder, ZoneChips } from "@/components/FitReadout";
import { useStore } from "@/lib/store";
import { fitLabel } from "@/lib/fit-engine";
import type { Product } from "@/lib/types";

/**
 * El panel de la extension.
 *
 * En el prototipo se dibuja superpuesto sobre una tienda falsa; empaquetado
 * como extension MV3 este mismo componente se inyecta sobre el ecommerce real
 * de cualquier marca. La logica no cambia: detecta la prenda, la cruza contra
 * el perfil y contesta una sola pregunta en el momento de la decision.
 */
export function ExtensionPanel({ product }: { product: Product }) {
  const { profile, calibration, fitFor, hydrated } = useStore();
  const [open, setOpen] = useState(true);
  const [size, setSize] = useState<string | null>(null);

  const fitResult = fitFor(product);

  useEffect(() => {
    setSize(null);
  }, [product.id]);

  if (!hydrated) return null;

  const selected =
    (size && fitResult?.all.find((s) => s.size === size)) || fitResult?.recommended || null;

  if (!open) {
    return (
      <button
        type="button"
        onClick={() => setOpen(true)}
        className="fixed bottom-5 right-5 z-50 flex items-center gap-2 rounded-full px-4 py-3 text-sm font-semibold shadow-lg"
        style={{ background: "var(--accent)", color: "var(--accent-ink)", boxShadow: "var(--shadow-lg)" }}
      >
        <Mark />
        {fitResult?.recommended ? `Tu talle: ${fitResult.recommended.size}` : "Ver mi calce"}
      </button>
    );
  }

  return (
    <aside
      className="fixed inset-x-0 bottom-0 z-50 max-h-[82vh] overflow-y-auto rounded-t-2xl border sm:inset-x-auto sm:bottom-5 sm:right-5 sm:max-h-[86vh] sm:w-[350px] sm:rounded-2xl"
      style={{ background: "var(--surface)", boxShadow: "var(--shadow-lg)" }}
      aria-label="Kokoro: calce de esta prenda"
    >
      <header
        className="sticky top-0 flex items-center gap-2 border-b px-4 py-2.5"
        style={{ background: "var(--surface)" }}
      >
        <Mark />
        <span className="font-display text-sm font-semibold">Kokoro</span>
        <span className="text-[11px]" style={{ color: "var(--muted)" }}>
          extension
        </span>
        <button
          type="button"
          onClick={() => setOpen(false)}
          className="ml-auto text-lg leading-none"
          style={{ color: "var(--muted)" }}
          aria-label="Minimizar"
        >
          &times;
        </button>
      </header>

      {!profile || !fitResult || !calibration ? (
        <div className="space-y-3 p-4">
          <p className="font-display text-lg leading-snug">
            Te queda bien esta prenda?
          </p>
          <p className="text-sm leading-relaxed" style={{ color: "var(--muted)" }}>
            Cargá tus medidas una vez y Kokoro te dice qué talle pedir en esta y en
            cualquier otra marca.
          </p>
          <Link
            href="/onboarding"
            className="block rounded-full px-4 py-2.5 text-center text-sm font-semibold"
            style={{ background: "var(--accent)", color: "var(--accent-ink)" }}
          >
            Armar mi perfil
          </Link>
          <p className="text-[11px] leading-relaxed" style={{ color: "var(--muted)" }}>
            Toma un minuto. Podés no dar ninguna medida y calibrar solo con los talles
            que ya usás.
          </p>
        </div>
      ) : (
        <div className="space-y-4 p-4">
          <div className="flex gap-3">
            <div className="w-[104px] shrink-0">
              <Avatar
                measurements={calibration.measurements}
                product={product}
                fit={selected}
                showFitMap
              />
            </div>
            <div className="min-w-0 flex-1 space-y-2">
              {selected ? (
                <>
                  <div className="flex items-center gap-2.5">
                    <ScoreRing score={selected.score} size={54} />
                    <div className="min-w-0">
                      <p className="font-display text-base leading-tight">
                        {fitLabel(selected)}
                      </p>
                      <p className="text-xs" style={{ color: "var(--muted)" }}>
                        Talle <strong style={{ color: "var(--ink)" }}>{selected.size}</strong>
                        {selected.size !== fitResult.recommended?.size && " (elegido)"}
                      </p>
                    </div>
                  </div>
                  <ZoneChips fit={selected} />
                </>
              ) : (
                <p className="text-sm">Sin talles disponibles para tu cuerpo.</p>
              )}
            </div>
          </div>

          <FitNotes notes={fitResult.notes.slice(0, 3)} />

          <div className="space-y-1.5 border-t pt-3">
            <div className="flex items-center justify-between">
              <p className="text-xs font-semibold uppercase tracking-wide" style={{ color: "var(--muted)" }}>
                Todos los talles
              </p>
              <ConfidenceBadge confidence={fitResult.confidence} />
            </div>
            <SizeLadder result={fitResult} onPick={setSize} selected={selected?.size} />
          </div>

          <p className="text-[11px] leading-relaxed" style={{ color: "var(--muted)" }}>
            Calculado con tus medidas calibradas contra la tabla real de la marca. Nada
            de esto se le manda a la tienda.
          </p>
        </div>
      )}
    </aside>
  );
}

function Mark() {
  return (
    <span
      className="grid h-5 w-5 shrink-0 place-items-center rounded-full text-[10px] font-bold"
      style={{ background: "var(--accent)", color: "var(--accent-ink)" }}
      aria-hidden
    >
      K
    </span>
  );
}
