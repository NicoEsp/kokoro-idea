"use client";

import { useId, useMemo } from "react";

import { buildGarment, buildGeometry } from "@/lib/avatar-geometry";
import type { BodyMeasurements, FitZone, Product, SizeFit } from "@/lib/types";
import { VERDICT_COLOR, VERDICT_COPY, ZONE_LABELS } from "@/lib/types";

const VIEW_W = 220;
const VIEW_H = 470;

/** Volumen base que agrega el corte, antes de ajustarlo por el talle elegido. */
const CUT_EASE_PX: Record<Product["cut"], number> = {
  ajustado: -1,
  regular: 2.5,
  oversize: 8,
};

const ZONE_TO_HW: Record<FitZone, "shoulder" | "bust" | "waist" | "hip" | "thigh"> = {
  shoulder: "shoulder",
  bust: "bust",
  waist: "waist",
  hip: "hip",
  thigh: "thigh",
  inseam: "thigh",
};

export interface AvatarProps {
  measurements: BodyMeasurements;
  product?: Product;
  colorHex?: string;
  /** Talle evaluado: tine el mapa de calce y ajusta como cae la prenda. */
  fit?: SizeFit | null;
  showFitMap?: boolean;
  showLabels?: boolean;
  className?: string;
}

export function Avatar({
  measurements,
  product,
  colorHex,
  fit,
  showFitMap = true,
  showLabels = false,
  className,
}: AvatarProps) {
  const uid = useId().replace(/:/g, "");
  const geo = useMemo(() => buildGeometry(measurements), [measurements]);

  const easePx = useMemo(() => {
    if (!product) return 0;
    const base = CUT_EASE_PX[product.cut];
    if (!fit || fit.zones.length === 0) return base;
    const avgRatio =
      fit.zones.reduce((acc, z) => acc + z.ratio, 0) / fit.zones.length;
    // Si el cuerpo excede el talle la prenda se pega; si sobra talle, cae suelta.
    return Math.max(-3, Math.min(14, base - avgRatio * 3.2));
  }, [product, fit]);

  const garment = useMemo(
    () => (product ? buildGarment(product.silhouette, geo, easePx) : null),
    [product, geo, easePx],
  );

  const garmentColor = colorHex ?? product?.colors[0]?.hex ?? "#8a8a8a";
  const bodyClip = `body-${uid}`;
  const garmentClip = `garment-${uid}`;

  // Orden de dibujo: cuerpo, prenda, mapa de calce, y recien despues los
  // brazos. Un cuerpo de frente lleva los brazos delante de la ropa, y las
  // mangas delante de los brazos.
  const corePaths = [geo.neckPath, geo.torsoPath, ...geo.legPaths];
  const armPaths = geo.armPaths;
  const bodyPaths = [...corePaths, ...armPaths];
  const garmentBody = garment?.paths ?? [];
  const sleeves = garment?.sleeves ?? [];
  const garmentAll = [...garmentBody, ...sleeves];

  const mapZones = showFitMap && fit ? fit.zones : [];
  const clipTarget = garmentBody.length > 0 ? garmentClip : bodyClip;

  return (
    <div className={`relative ${className ?? ""}`}>
      <svg
        viewBox={geo.viewBox}
        className="block w-full h-auto"
        role="img"
        aria-label={
          product
            ? `Avatar con ${product.name}${fit ? `, talle ${fit.size}` : ""}`
            : "Avatar segun tus medidas"
        }
      >
        <defs>
          <clipPath id={bodyClip}>
            <ellipse cx={geo.head.cx} cy={geo.head.cy} rx={geo.head.rx} ry={geo.head.ry} />
            {bodyPaths.map((d, i) => (
              <path key={i} d={d} />
            ))}
          </clipPath>
          {garmentAll.length > 0 && (
            <clipPath id={garmentClip}>
              {garmentAll.map((d, i) => (
                <path key={i} d={d} />
              ))}
            </clipPath>
          )}
          <linearGradient id={`sheen-${uid}`} x1="0" y1="0" x2="1" y2="0">
            <stop offset="0%" stopColor="#fff" stopOpacity="0.22" />
            <stop offset="45%" stopColor="#fff" stopOpacity="0" />
            <stop offset="100%" stopColor="#000" stopOpacity="0.14" />
          </linearGradient>
        </defs>

        {/* Sombra de apoyo: ancla la figura al piso. */}
        <ellipse
          cx={geo.centerX}
          cy={geo.floorY + 4}
          rx={geo.hw.hip * 1.15}
          ry={5}
          fill="var(--ink)"
          opacity="0.1"
        />

        {/* Cuerpo, sin brazos: van al final para quedar delante de la ropa.
            La cabeza se dibuja despues del cuello para taparle el remate. */}
        <g fill="var(--avatar-skin)" stroke="var(--ink)" strokeOpacity="0.26" strokeWidth="1">
          {corePaths.map((d, i) => (
            <path key={i} d={d} />
          ))}
          <ellipse cx={geo.head.cx} cy={geo.head.cy} rx={geo.head.rx} ry={geo.head.ry} />
        </g>

        {/* Prenda */}
        {garmentBody.length > 0 && (
          <g>
            {garmentBody.map((d, i) => (
              <path key={i} d={d} fill={garmentColor} />
            ))}
            <g clipPath={`url(#${garmentClip})`}>
              <rect x="0" y="0" width={VIEW_W} height={VIEW_H} fill={`url(#sheen-${uid})`} />
            </g>
          </g>
        )}

        {/* Mapa de calce: colorea la zona, no tapa la prenda. */}
        {mapZones.length > 0 && (
          <g clipPath={`url(#${clipTarget})`}>
            {mapZones.map((z) => {
              const band = geo.bands[z.zone];
              if (!band) return null;
              return (
                <rect
                  key={z.zone}
                  x={0}
                  y={band.y0}
                  width={VIEW_W}
                  height={Math.max(4, band.y1 - band.y0)}
                  fill={VERDICT_COLOR[z.verdict]}
                  opacity={z.verdict === "perfecto" ? 0.22 : 0.42}
                />
              );
            })}
          </g>
        )}

        {/* Contorno de la prenda, por encima del mapa. */}
        {garmentBody.length > 0 && (
          <g fill="none" stroke="var(--ink)" strokeOpacity="0.2" strokeWidth="0.9">
            {garmentBody.map((d, i) => (
              <path key={i} d={d} />
            ))}
          </g>
        )}

        {/* Brazos delante de la ropa, y mangas delante de los brazos. */}
        <g fill="var(--avatar-skin)" stroke="var(--ink)" strokeOpacity="0.16" strokeWidth="1">
          {armPaths.map((d, i) => (
            <path key={i} d={d} />
          ))}
        </g>
        {sleeves.length > 0 && (
          <g stroke="var(--ink)" strokeOpacity="0.2" strokeWidth="0.9">
            {sleeves.map((d, i) => (
              <path key={i} d={d} fill={garmentColor} />
            ))}
          </g>
        )}

      </svg>

      {showLabels &&
        mapZones.map((z, index) => {
          const band = geo.bands[z.zone];
          if (!band) return null;
          const midY = (band.y0 + band.y1) / 2;
          const hw = geo.hw[ZONE_TO_HW[z.zone]];
          const right = index % 2 === 0;
          const edge = ((geo.centerX + hw + 4) / VIEW_W) * 100;

          return (
            <div
              key={z.zone}
              className="absolute flex items-center gap-1.5 pointer-events-none"
              style={{
                top: `${(midY / VIEW_H) * 100}%`,
                ...(right
                  ? { left: `${edge}%` }
                  : { right: `${edge}%`, flexDirection: "row-reverse" }),
                transform: "translateY(-50%)",
              }}
            >
              <span
                className="h-px w-3 sm:w-5"
                style={{ background: VERDICT_COLOR[z.verdict] }}
              />
              <span
                className="whitespace-nowrap rounded-full px-1.5 py-0.5 text-[10px] font-medium leading-none sm:px-2 sm:py-1 sm:text-[11px]"
                style={{
                  background: "var(--surface)",
                  border: `1px solid ${VERDICT_COLOR[z.verdict]}`,
                  color: VERDICT_COLOR[z.verdict],
                }}
              >
                {ZONE_LABELS[z.zone]}: {VERDICT_COPY[z.verdict].toLowerCase()}
              </span>
            </div>
          );
        })}
    </div>
  );
}
