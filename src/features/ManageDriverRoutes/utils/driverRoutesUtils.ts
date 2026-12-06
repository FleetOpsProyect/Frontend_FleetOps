import type { RouteRecord } from '../../../shared/types/domain';
import { isValidLatitude, isValidLongitude } from '../../../shared/utils/validators';

export function extractCoords(route: RouteRecord | null) {
  if (!route) {
    return { originLat: null, originLon: null, destLat: null, destLon: null };
  }
  return {
    originLat: route.origen?.latitud ?? route.origen_latitud ?? null,
    originLon: route.origen?.longitud ?? route.origen_longitud ?? null,
    destLat: route.destino?.latitud ?? route.destino_latitud ?? null,
    destLon: route.destino?.longitud ?? route.destino_longitud ?? null,
  };
}

export function validateCloseRouteCoords(
  latText: string,
  lonText: string,
): Record<string, string> {
  const errors: Record<string, string> = {};
  const hasLat = latText.trim() !== '';
  const hasLon = lonText.trim() !== '';

  if (hasLat !== hasLon) {
    errors.coords = 'Si ingresas coordenadas manuales, completa latitud y longitud.';
    return errors;
  }
  if (hasLat && hasLon) {
    const lat = Number(latText);
    const lon = Number(lonText);
    if (!isValidLatitude(lat)) errors.lat = 'Latitud debe estar entre -90 y 90.';
    if (!isValidLongitude(lon)) errors.lon = 'Longitud debe estar entre -180 y 180.';
  }
  return errors;
}
