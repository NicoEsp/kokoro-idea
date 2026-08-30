"use client";

import { useId, useMemo } from "react";

import { buildGarment, buildGeometry } from "@/lib/avatar-geometry";
import type { BodyMeasurements, Product } from "@/lib/types";

/**
 * "Foto" de producto. No hay fotos en el prototipo, asi que la prenda se
 * dibuja sola: la misma silueta que se le pone al avatar, sobre un cuerpo de
 * referencia fijo para que todas las prendas se comparen a la misma escala.
 */
const REFERENCE_BODY: BodyMeasurements = {
  height: 168,
  bust: 90,
  waist: 72,
  hip: 98,
};

const CUT_EASE = { ajustado: 0, regular: 3, oversize: 8 } as const;

export function GarmentSwatch({
  product,
  colorHex,
  className,
}: {
  product: Product;
  colorHex?: string;
  className?: string;
}) {
  const uid = useId().replace(/:/g, "");
  const geo = useMemo(() => buildGeometry(REFERENCE_BODY), []);
  const garment = useMemo(
    () => buildGarment(product.silhouette, geo, CUT_EASE[product.cut]),
    [product.silhouette, product.cut, geo],
  );

  const color = colorHex ?? product.colors[0]?.hex ?? "#8a8a8a";
  const paths = [...garment.paths, ...garment.sleeves];

  // Recorte al alto que realmente ocupa la prenda, para que llene la tarjeta.
  const box = boundingBox(paths);

  return (
    <svg
      viewBox={`${box.x} ${box.y} ${box.w} ${box.h}`}
      className={className}
      role="img"
      aria-label={product.name}
      preserveAspectRatio="xMidYMid meet"
    >
      <defs>
        <linearGradient id={`g-${uid}`} x1="0" y1="0" x2="1" y2="0.35">
          <stop offset="0%" stopColor="#fff" stopOpacity="0.26" />
          <stop offset="55%" stopColor="#fff" stopOpacity="0" />
          <stop offset="100%" stopColor="#000" stopOpacity="0.16" />
        </linearGradient>
        <clipPath id={`c-${uid}`}>
          {paths.map((d, i) => (
            <path key={i} d={d} />
          ))}
        </clipPath>
      </defs>
      {paths.map((d, i) => (
        <path key={i} d={d} fill={color} />
      ))}
      <g clipPath={`url(#c-${uid})`}>
        <rect x={box.x} y={box.y} width={box.w} height={box.h} fill={`url(#g-${uid})`} />
      </g>
      <g fill="none" stroke="#000" strokeOpacity="0.16" strokeWidth="0.8">
        {paths.map((d, i) => (
          <path key={i} d={d} />
        ))}
      </g>
    </svg>
  );
}

/** Caja que envuelve los paths, leyendo los numeros del propio path. */
function boundingBox(paths: string[]) {
  let minX = Infinity;
  let maxX = -Infinity;
  let minY = Infinity;
  let maxY = -Infinity;

  for (const d of paths) {
    const nums = d.match(/-?\d+(\.\d+)?/g);
    if (!nums) continue;
    for (let i = 0; i + 1 < nums.length; i += 2) {
      const x = Number(nums[i]);
      const y = Number(nums[i + 1]);
      if (x < minX) minX = x;
      if (x > maxX) maxX = x;
      if (y < minY) minY = y;
      if (y > maxY) maxY = y;
    }
  }

  if (!Number.isFinite(minX)) return { x: 0, y: 0, w: 220, h: 470 };

  const pad = 8;
  return {
    x: minX - pad,
    y: minY - pad,
    w: maxX - minX + pad * 2,
    h: maxY - minY + pad * 2,
  };
}
