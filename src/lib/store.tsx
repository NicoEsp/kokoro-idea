"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from "react";

import type {
  Product,
  RejectReason,
  SwipeDecision,
  SwipeEvent,
  UserProfile,
} from "./types";
import { calibrateProfile, type CalibrationResult } from "./calibration";
import { evaluateFit } from "./fit-engine";
import type { FitResult } from "./types";
import { findChart, getBrand, getChartById } from "@/data/brands";

/**
 * Estado del cliente.
 *
 * En el prototipo todo vive en localStorage: no hay backend y no se sube el
 * cuerpo de nadie a ningun lado. En produccion este mismo contrato se apoya
 * sobre una API, y el punto importante es que el limite ya esta dibujado aca:
 * el perfil es de la usuaria, y lo que sale hacia la marca es lo que decide el
 * nivel de consentimiento, no lo que la marca haya pagado.
 */

const PROFILE_KEY = "kokoro.profile.v1";
const SWIPES_KEY = "kokoro.swipes.v1";

interface StoreValue {
  hydrated: boolean;
  profile: UserProfile | null;
  calibration: CalibrationResult | null;
  saveProfile: (profile: UserProfile) => void;
  updateProfile: (patch: Partial<UserProfile>) => void;
  resetProfile: () => void;
  swipes: SwipeEvent[];
  recordSwipe: (
    product: Product,
    decision: SwipeDecision,
    reason?: RejectReason,
  ) => void;
  clearSwipes: () => void;
  fitFor: (product: Product) => FitResult | null;
}

const StoreContext = createContext<StoreValue | null>(null);

function readJson<T>(key: string): T | null {
  if (typeof window === "undefined") return null;
  try {
    const raw = window.localStorage.getItem(key);
    return raw ? (JSON.parse(raw) as T) : null;
  } catch {
    return null;
  }
}

function writeJson(key: string, value: unknown) {
  try {
    window.localStorage.setItem(key, JSON.stringify(value));
  } catch {
    /* modo privado o storage bloqueado: la app sigue funcionando en memoria */
  }
}

export function StoreProvider({ children }: { children: ReactNode }) {
  const [hydrated, setHydrated] = useState(false);
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [swipes, setSwipes] = useState<SwipeEvent[]>([]);

  useEffect(() => {
    setProfile(readJson<UserProfile>(PROFILE_KEY));
    setSwipes(readJson<SwipeEvent[]>(SWIPES_KEY) ?? []);
    setHydrated(true);
  }, []);

  const saveProfile = useCallback((next: UserProfile) => {
    setProfile(next);
    writeJson(PROFILE_KEY, next);
  }, []);

  const updateProfile = useCallback((patch: Partial<UserProfile>) => {
    setProfile((current) => {
      if (!current) return current;
      const next = { ...current, ...patch };
      writeJson(PROFILE_KEY, next);
      return next;
    });
  }, []);

  const resetProfile = useCallback(() => {
    setProfile(null);
    setSwipes([]);
    try {
      window.localStorage.removeItem(PROFILE_KEY);
      window.localStorage.removeItem(SWIPES_KEY);
    } catch {
      /* nada que limpiar */
    }
  }, []);

  const calibration = useMemo(() => {
    if (!profile) return null;
    return calibrateProfile(profile.measurements, profile.calibration, findChart);
  }, [profile]);

  const fitFor = useCallback(
    (product: Product): FitResult | null => {
      if (!profile || !calibration) return null;
      const chart = getChartById(product.sizeChartId);
      const brand = getBrand(product.brandId);
      if (!chart || !brand) return null;

      return evaluateFit({
        measurements: calibration.measurements,
        preferences: profile.fitPreferences,
        product,
        chart,
        brand,
        calibrationStrength: calibration.strength,
        estimated: profile.measurementSource === "estimada",
      });
    },
    [profile, calibration],
  );

  const recordSwipe = useCallback(
    (product: Product, decision: SwipeDecision, reason?: RejectReason) => {
      const fit = fitFor(product);
      const event: SwipeEvent = {
        productId: product.id,
        decision,
        reason,
        recommendedSize: fit?.recommended?.size ?? null,
        fitScore: fit?.recommended?.score ?? 0,
        at: new Date().toISOString(),
      };
      setSwipes((current) => {
        const next = [...current.filter((s) => s.productId !== product.id), event];
        writeJson(SWIPES_KEY, next);
        return next;
      });
    },
    [fitFor],
  );

  const clearSwipes = useCallback(() => {
    setSwipes([]);
    writeJson(SWIPES_KEY, []);
  }, []);

  const value = useMemo<StoreValue>(
    () => ({
      hydrated,
      profile,
      calibration,
      saveProfile,
      updateProfile,
      resetProfile,
      swipes,
      recordSwipe,
      clearSwipes,
      fitFor,
    }),
    [
      hydrated,
      profile,
      calibration,
      saveProfile,
      updateProfile,
      resetProfile,
      swipes,
      recordSwipe,
      clearSwipes,
      fitFor,
    ],
  );

  return <StoreContext.Provider value={value}>{children}</StoreContext.Provider>;
}

export function useStore(): StoreValue {
  const ctx = useContext(StoreContext);
  if (!ctx) throw new Error("useStore tiene que usarse adentro de <StoreProvider>");
  return ctx;
}
