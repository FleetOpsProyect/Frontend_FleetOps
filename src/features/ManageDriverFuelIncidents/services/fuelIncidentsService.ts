import { apiClient } from '../../../shared/services/apiClient';
import type { FuelRecord, Incident, IncidentSeverity } from '../../../shared/types/domain';
import { getBogotaIsoNow } from '../../../shared/utils/formatters';

export interface RegisterFuelPayload {
  assignment_id: string;
  gallons_purchased: number;
  total_cost: number;
  odometer_km: number;
  full_tank: boolean;
}

export interface RegisterIncidentPayload {
  assignment_id: string;
  severity: IncidentSeverity;
  description: string;
  reported_at?: string;
}

export async function registerFuelRecord(payload: RegisterFuelPayload): Promise<FuelRecord> {
  const { data } = await apiClient.post<FuelRecord>('/fuel_records', payload);
  return data;
}

export async function getFuelRecordById(fuelRecordId: string): Promise<FuelRecord> {
  const { data } = await apiClient.get<FuelRecord>(
    `/fuel_records/${encodeURIComponent(fuelRecordId)}`,
  );
  return data;
}

export async function registerRouteIncident(payload: RegisterIncidentPayload): Promise<Incident> {
  const { data } = await apiClient.post<Incident>('/incidents', {
    ...payload,
    reported_at: payload.reported_at ?? getBogotaIsoNow(),
  });
  return data;
}
