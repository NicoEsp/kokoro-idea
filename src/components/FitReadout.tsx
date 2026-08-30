"use client";

import type { Confidence, FitResult, SizeFit } from "@/lib/types";
import { VERDICT_COLOR, VERDICT_COPY, ZONE_LABELS } from "@/lib/types";
import { fitLabel } from "@/lib/fit-engine";

export function scoreColor(score: number): string {
  if (score >= 84) return "var(--fit-perfect)";
  if (score >= 66) return "var(--fit-snug)";
  if (score >= 45) return "var(--fit-loose)";
  return "var(--fit-tight)";
}

export function ScoreRing({ score, size = 72 }: { score: number; size?: number }) {
  const stroke = size * 0.09;
  const r = (size - stroke) / 2;
  const c = 2 * Math.PI * r;

  return (
    <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`} aria-hidden>
      <circle
        cx={size / 2}
        cy={size / 2}
        r={r}
        fill="none"
        stroke="var(--line)"
        strokeWidth={stroke}
      />
      <circle
        cx={size / 2}
        cy={size / 2}
        r={r}
        fill="none"
        stroke={scoreColor(score)}
        strokeWidth={stroke}
        strokeLinecap="round"
        strokeDasharray={`${(c * score) / 100} ${c}`}
        transform={`rotate(-90 ${size / 2} ${size / 2})`}
      />
      <text
        x="50%"
        y="50%"
        textAnchor="middle"
        dominantBaseline="central"
        fontSize={size * 0.32}
        fontWeight="600"
        fill="var(--ink)"
      >
        {score}
      </text>
    </svg>
  );
}

const CONFIDENCE_COPY: Record<Confidence, string> = {
  alta: "Precision alta",
  media: "Precision media",
  baja: "Precision baja",
};

export function ConfidenceBadge({ confidence }: { confidence: Confidence }) {
  const color =
    confidence === "alta"
      ? "var(--fit-perfect)"
      : confidence === "media"
        ? "var(--fit-snug)"
        : "var(--muted)";

  return (
    <span
      className="inline-flex items-center gap-1.5 rounded-full border px-2 py-0.5 text-[11px] font-medium"
      style={{ borderColor: color, color }}
    >
      <span className="h-1.5 w-1.5 rounded-full" style={{ background: color }} />
      {CONFIDENCE_COPY[confidence]}
    </span>
  );
}

export function ZoneChips({ fit }: { fit: SizeFit }) {
  return (
    <div className="flex flex-wrap gap-1.5">
      {fit.zones.map((z) => (
        <span
          key={z.zone}
          className="rounded-full border px-2 py-0.5 text-[11px]"
          style={{ borderColor: VERDICT_COLOR[z.verdict], color: VERDICT_COLOR[z.verdict] }}
        >
          {ZONE_LABELS[z.zone]}: {VERDICT_COPY[z.verdict].toLowerCase()}
        </span>
      ))}
    </div>
  );
}

/**
 * Escalera de talles. Mostrar todos los talles con su puntaje, y no solo el
 * recomendado, es lo que convierte la recomendacion en algo verificable: se ve
 * por que gana ese talle y que tan cerca quedo el de al lado.
 */
export function SizeLadder({
  result,
  onPick,
  selected,
}: {
  result: FitResult;
  onPick?: (size: string) => void;
  selected?: string;
}) {
  const max = Math.max(...result.all.map((s) => s.score), 1);

  return (
    <ul className="space-y-1">
      {result.all.map((fit) => {
        const isRecommended = result.recommended?.size === fit.size;
        const isSelected = selected === fit.size;
        const Row = onPick ? "button" : "div";

        return (
          <li key={fit.size}>
            <Row
              {...(onPick
                ? { onClick: () => onPick(fit.size), type: "button" as const }
                : {})}
              className="flex w-full items-center gap-3 rounded-lg px-2 py-1.5 text-left transition-colors"
              style={{
                background: isSelected ? "var(--surface-2)" : "transparent",
                opacity: fit.available ? 1 : 0.42,
                cursor: onPick ? "pointer" : "default",
              }}
            >
              <span
                className="w-9 shrink-0 text-sm font-semibold tabular-nums"
                style={{ color: isRecommended ? "var(--accent)" : "var(--ink)" }}
              >
                {fit.size}
              </span>

              <span
                className="relative h-1.5 flex-1 overflow-hidden rounded-full"
                style={{ background: "var(--line)" }}
              >
                <span
                  className="absolute inset-y-0 left-0 rounded-full"
                  style={{
                    width: `${(fit.score / max) * 100}%`,
                    background: scoreColor(fit.score),
                  }}
                />
              </span>

              <span
                className="w-8 shrink-0 text-right text-xs tabular-nums"
                style={{ color: "var(--muted)" }}
              >
                {fit.score}
              </span>

              <span className="w-24 shrink-0 text-right text-[11px]" style={{ color: "var(--muted)" }}>
                {!fit.available ? "sin stock" : isRecommended ? "recomendado" : ""}
              </span>
            </Row>
          </li>
        );
      })}
    </ul>
  );
}

export function FitHeadline({ fit }: { fit: SizeFit }) {
  return (
    <div className="flex items-center gap-3">
      <ScoreRing score={fit.score} />
      <div className="min-w-0">
        <p className="font-display text-xl leading-tight">{fitLabel(fit)}</p>
        <p className="text-sm" style={{ color: "var(--muted)" }}>
          Pedi el talle <strong style={{ color: "var(--ink)" }}>{fit.size}</strong>
        </p>
      </div>
    </div>
  );
}

export function FitNotes({ notes }: { notes: string[] }) {
  if (notes.length === 0) return null;
  return (
    <ul className="space-y-1.5 text-sm leading-relaxed" style={{ color: "var(--ink-soft)" }}>
      {notes.map((note, i) => (
        <li key={i} className="flex gap-2">
          <span aria-hidden style={{ color: "var(--accent)" }}>
            —
          </span>
          <span>{note}</span>
        </li>
      ))}
    </ul>
  );
}
