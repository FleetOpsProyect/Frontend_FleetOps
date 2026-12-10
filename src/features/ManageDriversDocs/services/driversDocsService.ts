import { apiClient } from '../../../shared/services/apiClient';
import type {
  ComplianceResponse,
  DocumentOwnerType,
  Driver,
  ExpiringDocumentItem,
  FleetDocument,
  PaginatedResult,
} from '../../../shared/types/domain';
import { extractArray, extractTotal } from '../../../shared/utils/validators';

/* ---------- G9: Conductores ---------- */
export async function listDrivers(params: {
  status?: string;
  valid_until?: string;
  page?: number;
  size?: number;
}): Promise<PaginatedResult<Driver>> {
  const query: Record<string, string | number> = {};
  if (params.status && params.status !== 'ALL') query.status = params.status;
  if (params.valid_until) {
    query.valid_until = params.valid_until;
  } else {
    query.page = params.page ?? 0;
    query.size = params.size ?? 15;
  }

  const { data } = await apiClient.get<Record<string, unknown>>('/drivers', { params: query });
  const items = extractArray<Driver>(data);
  return {
    items,
    page: typeof data?.page === 'number' ? data.page : 0,
    size: typeof data?.size === 'number' ? data.size : params.size ?? 15,
    total: extractTotal(data, items.length),
  };
}

export async function getDriverDetail(driverId: string): Promise<Driver> {
  const { data } = await apiClient.get<Driver>(`/drivers/${encodeURIComponent(driverId)}`);
  return data;
}

export async function createDriver(payload: {
  full_name: string;
  document_number: string;
  email: string;
  phone?: string;
}): Promise<Driver> {
  const { data } = await apiClient.post<Driver>('/drivers', payload);
  return data;
}

export interface ProvisionedDriverCredentials {
  username: string;
  password: string;
  driver_id: string;
  group?: string;
}

export async function provisionDriverCognito(payload: {
  driver_id: string;
  email: string;
  document_number: string;
  full_name: string;
}): Promise<ProvisionedDriverCredentials> {
  const { data } = await apiClient.post<ProvisionedDriverCredentials>('/provision-driver', payload);
  return data;
}

export async function updateDriver(
  driverId: string,
  payload: { full_name: string; email: string; phone?: string },
): Promise<Driver> {
  const { data } = await apiClient.put<Driver>(`/drivers/${encodeURIComponent(driverId)}`, payload);
  return data;
}

export async function releaseDriverMedicalHold(driverId: string, notes?: string): Promise<Driver> {
  const body = notes?.trim() ? { notes: notes.trim() } : {};
  const { data } = await apiClient.post<Driver>(
    `/drivers/${encodeURIComponent(driverId)}/medical-release`,
    body,
  );
  return data;
}

/* ---------- G1: Documentación y Seguros ---------- */
export async function listDocuments(params: {
  owner_type?: string;
  document_type?: string;
  status?: string;
  page?: number;
  size?: number;
}): Promise<PaginatedResult<FleetDocument>> {
  const query: Record<string, string | number> = {
    page: params.page ?? 0,
    size: params.size ?? 15,
  };
  if (params.owner_type && params.owner_type !== 'ALL') query.owner_type = params.owner_type;
  if (params.document_type && params.document_type !== 'ALL') {
    query.document_type = params.document_type;
  }
  if (params.status && params.status !== 'ALL') query.status = params.status;

  const { data } = await apiClient.get<Record<string, unknown>>('/documents', { params: query });
  const items = extractArray<FleetDocument>(data);
  return {
    items,
    page: typeof data?.page === 'number' ? data.page : 0,
    size: typeof data?.size === 'number' ? data.size : params.size ?? 15,
    total: extractTotal(data, items.length),
  };
}

export async function createDocument(payload: {
  document_type: string;
  owner_type: DocumentOwnerType;
  owner_id: string;
  document_number: string;
  issuing_entity: string;
  issue_date: string;
  expiration_date?: string;
  license_category?: string;
}): Promise<FleetDocument> {
  const { data } = await apiClient.post<FleetDocument>('/documents', payload);
  return data;
}

export async function renewDocument(
  documentId: string,
  payload: {
    document_number: string;
    issuing_entity: string;
    issue_date: string;
    expiration_date: string;
    license_category?: string;
  },
): Promise<FleetDocument> {
  const { data } = await apiClient.post<FleetDocument>(
    `/documents/${encodeURIComponent(documentId)}/renewals`,
    payload,
  );
  return data;
}

export async function patchDocument(
  documentId: string,
  payload: {
    document_number?: string;
    issuing_entity?: string;
    issue_date?: string;
    expiration_date?: string;
    license_category?: string;
  },
): Promise<FleetDocument> {
  const { data } = await apiClient.patch<FleetDocument>(
    `/documents/${encodeURIComponent(documentId)}`,
    payload,
  );
  return data;
}

export async function cancelDocument(documentId: string, reason: string): Promise<FleetDocument> {
  const { data } = await apiClient.post<FleetDocument>(
    `/documents/${encodeURIComponent(documentId)}/cancellation`,
    { reason },
  );
  return data;
}

export async function listExpiringDocuments(days: number): Promise<ExpiringDocumentItem[]> {
  const { data } = await apiClient.get('/documents/expiring-soon', {
    params: { days, page: 0, size: 50 },
  });
  return extractArray<ExpiringDocumentItem>(data);
}

export async function checkEntityCompliance(
  ownerType: DocumentOwnerType,
  ownerId: string,
): Promise<ComplianceResponse> {
  const { data } = await apiClient.get<ComplianceResponse>('/documents/compliance', {
    params: { owner_type: ownerType, owner_id: ownerId },
  });
  return data;
}
