const UUID_REGEX = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const PLATE_REGEX = /^[A-Z0-9]{6}$/;
const DOC_NUMBER_REGEX = /^\d{6,10}$/;

export function isValidUuid(value: string): boolean {
  return UUID_REGEX.test(value.trim());
}

export function isValidEmail(value: string): boolean {
  return EMAIL_REGEX.test(value.trim());
}

export function normalizePlate(raw: string): string {
  return raw.toUpperCase().replace(/[\s-]+/g, '');
}

export function isValidPlate(raw: string): boolean {
  return PLATE_REGEX.test(normalizePlate(raw));
}

export function isValidDriverDocNumber(raw: string): boolean {
  return DOC_NUMBER_REGEX.test(raw.trim());
}

export function isValidDateRange(start: string, end: string, allowEqual = true): boolean {
  if (!start || !end) return false;
  return allowEqual ? end >= start : end > start;
}

export function isValidLatitude(val: number): boolean {
  return !Number.isNaN(val) && val >= -90 && val <= 90;
}

export function isValidLongitude(val: number): boolean {
  return !Number.isNaN(val) && val >= -180 && val <= 180;
}

export function extractArray<T>(payload: unknown): T[] {
  if (Array.isArray(payload)) return payload as T[];
  if (!payload || typeof payload !== 'object') return [];
  const obj = payload as Record<string, unknown>;
  for (const key of ['content', 'contenido', 'data', 'items']) {
    if (Array.isArray(obj[key])) return obj[key] as T[];
  }
  return [];
}

export function extractTotal(payload: unknown, fallbackLength: number): number {
  if (!payload || typeof payload !== 'object') return fallbackLength;
  const obj = payload as Record<string, unknown>;
  for (const key of ['total', 'total_elements', 'totalElements']) {
    if (typeof obj[key] === 'number') return obj[key] as number;
  }
  return fallbackLength;
}
