import { type ClassValue, clsx } from 'clsx';
import { twMerge } from 'tailwind-merge';
import type { UnitSystem } from '@/types/settings';

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

export function formatDistanceKm(km: number, units: UnitSystem = 'metric'): string {
  if (units === 'imperial') {
    const mi = km * 0.621371;
    if (mi >= 1e6) return `${(mi / 1e6).toFixed(2)}M mi`;
    return `${Math.round(mi).toLocaleString()} mi`;
  }
  if (km >= 1e6) return `${(km / 1e6).toFixed(2)}M km`;
  return `${Math.round(km).toLocaleString()} km`;
}

export function formatTemperature(celsius: number, units: UnitSystem = 'metric'): string {
  if (units === 'imperial') {
    return `${Math.round((celsius * 9) / 5 + 32)} °F`;
  }
  return `${Math.round(celsius)} °C`;
}

export function formatSpeedKms(kms: number, units: UnitSystem = 'metric'): string {
  if (units === 'imperial') {
    return `${(kms * 0.621371).toFixed(2)} mi/s`;
  }
  return `${kms.toFixed(2)} km/s`;
}

export function formatOrbitalPeriod(days: number): string {
  if (days < 2) return `${(days * 24).toFixed(1)} hours`;
  if (days < 400) return `${days.toFixed(1)} days`;
  return `${(days / 365.25).toFixed(2)} years`;
}

export function formatRotationPeriod(hours: number): string {
  const abs = Math.abs(hours);
  const retro = hours < 0 ? ' (retrograde)' : '';
  if (abs < 48) return `${abs.toFixed(1)} h${retro}`;
  return `${(abs / 24).toFixed(1)} days${retro}`;
}

export function formatMassRelativeToEarth(massKg: number): string {
  const EARTH_MASS = 5.9722e24;
  const ratio = massKg / EARTH_MASS;
  if (ratio >= 1000) return `${ratio.toExponential(2)}× Earth`;
  if (ratio >= 10) return `${ratio.toFixed(1)}× Earth`;
  return `${ratio.toFixed(3)}× Earth`;
}

export function formatNumberCompact(value: number): string {
  if (!Number.isFinite(value)) return '—';
  const abs = Math.abs(value);
  if (abs >= 1e9) return `${(value / 1e9).toFixed(2)}B`;
  if (abs >= 1e6) return `${(value / 1e6).toFixed(2)}M`;
  if (abs >= 1e3) return `${(value / 1e3).toFixed(1)}K`;
  if (abs > 0 && abs < 0.01) return value.toExponential(2);
  return value.toFixed(2);
}

export function clamp(val: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, val));
}

export function seededRandom(seed: number): () => number {
  let s = seed % 2147483647;
  if (s <= 0) s += 2147483646;
  return () => {
    s = (s * 16807) % 2147483647;
    return (s - 1) / 2147483646;
  };
}
