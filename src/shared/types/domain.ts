export type UserRole =
  | 'FLEET_ADMIN'
  | 'DRIVER'
  | 'MAINTENANCE_TECHNICIAN'
  | 'MANAGEMENT'
  | 'EMPLOYEE';

export interface AuthSession {
  idToken: string;
  accessToken?: string;
  username: string;
  email: string;
  sub: string;
  role: UserRole;
  groups: string[];
  driverId: string | null;
  expiresAt: number;
  isDidacticNoAuth?: boolean;
}

export interface ApiFieldError {
  field: string;
  code?: string;
  message?: string;
}

export interface NormalizedApiError {
  status: number;
  code: string;
  message: string;
  fields: Record<string, string>;
  isNetworkError: boolean;
  isServiceUnavailable: boolean;
}

export interface PaginatedResult<T> {
  items: T[];
  page: number;
  size: number;
  total: number;
  summary?: Record<string, unknown>;
}

/* ---------- G7: Vehículos ---------- */
export type VehicleType = 'CAR' | 'PICKUP_TRUCK' | 'SPECIALIZED_VEHICLE';
export type VehicleStatus =
  | 'ACTIVE'
  | 'ON_ROUTE'
  | 'IN_MAINTENANCE'
  | 'BLOCKED'
  | 'INACTIVE_EXPIRED_DOCUMENTS'
  | 'DELETED';

export interface VehicleActiveBlock {
  block_key?: string;
  type?: string;
  source_id?: string;
  reason?: string;
  created_at?: string;
}

export interface Vehicle {
  vehicle_id: string;
  plate: string;
  vehicle_type: VehicleType | string;
  brand: string;
  model: string;
  year: number;
  color?: string | null;
  notes?: string | null;
  odometer_km: number;
  status: VehicleStatus | string;
  active_blocks?: Array<string | VehicleActiveBlock>;
  active_route_id?: string | null;
  deleted?: boolean;
  created_at?: string;
  updated_at?: string;
}

export interface VehicleHistoryItem {
  id?: string;
  previous_status?: string | null;
  new_status?: string;
  status?: string;
  reason?: string;
  cause?: string;
  reference_id?: string | null;
  created_at?: string;
  changed_at?: string;
}

/* ---------- G9: Conductores ---------- */
export type DriverStatus =
  | 'ACTIVE'
  | 'INACTIVE_EXPIRED_DOCUMENTS'
  | 'MEDICAL_HOLD_INCIDENT';

export interface Driver {
  id: string;
  full_name: string;
  document_number: string;
  email: string;
  phone?: string | null;
  status: DriverStatus | string;
  created_at?: string;
  updated_at?: string;
}

/* ---------- G1: Documentación y Seguros ---------- */
export type DocumentType =
  | 'SOAT'
  | 'TECHNICAL_INSPECTION'
  | 'PROPERTY_CARD'
  | 'DRIVER_LICENSE';

export type DocumentOwnerType = 'VEHICLE' | 'DRIVER';

export type DocumentStatus =
  | 'VALID'
  | 'EXPIRING_SOON'
  | 'EXPIRED'
  | 'REPLACED'
  | 'CANCELLED';

export interface FleetDocument {
  document_id: string;
  document_type: DocumentType | string;
  owner_type: DocumentOwnerType | string;
  owner_id: string;
  document_number: string;
  issuing_entity: string;
  issue_date: string;
  expiration_date?: string | null;
  license_category?: string | null;
  status: DocumentStatus | string;
  days_remaining?: number | null;
  previous_document_id?: string | null;
  cancellation_reason?: string | null;
  cancelled_at?: string | null;
  created_at?: string;
  updated_at?: string;
}

export interface ExpiringDocumentItem {
  document_id: string;
  document_type: DocumentType | string;
  owner_type: DocumentOwnerType | string;
  owner_id: string;
  license_plate?: string | null;
  full_name?: string | null;
  expiration_date: string;
  days_remaining: number;
  status: DocumentStatus | string;
}

export interface ComplianceResponse {
  owner_type: DocumentOwnerType;
  owner_id: string;
  evaluated_on: string;
  compliant: boolean;
  documents: Array<{
    document_id: string;
    document_type: string;
    status: string;
    expiration_date?: string | null;
    days_remaining?: number | null;
  }>;
  missing_documents: string[];
}

/* ---------- G2: Asignaciones ---------- */
export interface Assignment {
  id: string;
  employee_id: string;
  vehicle_id?: string | null;
  driver_id?: string | null;
  vehicle_type: string;
  status: string;
  start_date: string;
  end_date: string;
  origin?: string | null;
  destination?: string | null;
  created_at?: string;
}

/* ---------- G6: Telemetría y Rutas ---------- */
export type RouteStatus = 'EN_CURSO' | 'FINALIZADA' | 'INTERRUMPIDA';

export interface GeoCoord {
  latitud: number;
  longitud: number;
}

export interface RouteRecord {
  id: string;
  asignacion_id: string;
  vehiculo_id: string;
  conductor_id?: string;
  estado: RouteStatus | string;
  hora_inicio: string;
  hora_fin?: string | null;
  distancia_recorrida_km?: number | null;
  origen?: GeoCoord | null;
  destino?: GeoCoord | null;
  origen_latitud?: number | null;
  origen_longitud?: number | null;
  destino_latitud?: number | null;
  destino_longitud?: number | null;
}

/* ---------- G8: Combustible ---------- */
export interface FuelRecord {
  id: string;
  assignment_id: string;
  vehicle_id: string;
  driver_id: string;
  route_id?: string | null;
  gallons_purchased: number;
  total_cost: number;
  odometer_km: number;
  full_tank: boolean;
  efficiency_km_per_gallon?: number | null;
  anomalous_consumption: boolean;
  recorded_at: string;
}

export interface FuelSummary {
  total_cost: number;
  total_gallons: number;
  anomalous_records: number;
  total_records: number;
}

/* ---------- G5: Incidentes ---------- */
export type IncidentSeverity = 'minor' | 'severe';

export interface Incident {
  incident_id: string;
  assignment_id: string;
  severity: IncidentSeverity | string;
  status: string;
  description: string;
  reported_at: string;
  created_at?: string;
}

/* ---------- G3: Mantenimiento ---------- */
export type MaintenanceStatus = 'PROGRAMADO_PENDIENTE' | 'EN_PROCESO' | 'COMPLETADO' | 'CANCELADO';
export type MaintenanceType = 'PREVENTIVO' | 'CORRECTIVO';
export type MaintenanceRuleScope = 'GLOBAL' | 'CATEGORIA' | 'VEHICULO';
export type MaintenanceLogType = 'REVISION' | 'AVANCE' | 'NOVEDAD' | 'ASIGNACION_TECNICO';

export interface MaintenanceLogAttachment {
  id?: string;
  file_url: string;
  file_name: string;
  mime_type?: string | null;
  file_size_bytes?: number | null;
}

export interface MaintenanceLog {
  id: string;
  log_type: MaintenanceLogType | string;
  notes: string;
  cost_delta?: number | null;
  author_type?: string;
  author_id?: string;
  author_name?: string;
  registered_at: string;
  attachments?: MaintenanceLogAttachment[];
}

export interface MaintenanceOrder {
  id: string;
  vehicle_id: string;
  technician_id?: string | null;
  incident_id?: string | null;
  maintenance_type: MaintenanceType | string;
  status: MaintenanceStatus | string;
  origin?: string;
  current_mileage?: number | null;
  description: string;
  assigned_workshop?: string | null;
  cancel_reason?: string | null;
  total_cost?: number | null;
  created_at?: string;
  updated_at?: string;
  completed_at?: string | null;
  logs?: MaintenanceLog[];
}

export interface MaintenanceRule {
  id: string;
  scope_type: MaintenanceRuleScope | string;
  vehicle_category?: string | null;
  vehicle_id?: string | null;
  mileage_interval_km?: number | null;
  time_interval_days?: number | null;
  routine_description?: string | null;
  is_active: boolean;
  created_at?: string;
  updated_at?: string;
}

export interface Technician {
  id: string;
  name: string;
  email: string;
  phone_number?: string | null;
  is_active: boolean;
  created_at?: string;
}

/* ---------- G4: Notificaciones ---------- */
export type NotificationSeverity = 'INFO' | 'WARNING' | 'CRITICAL';
export type NotificationType =
  | 'INCIDENT'
  | 'ASSIGNMENT'
  | 'DOCUMENT'
  | 'MAINTENANCE'
  | 'FUEL'
  | 'GENERAL';

export interface FleetNotification {
  notification_id: string;
  alert_id: string;
  type: NotificationType | string;
  severity: NotificationSeverity | string;
  recipient_role: string;
  recipient_email?: string | null;
  subject?: string | null;
  message: string;
  reference_id?: string | null;
  origin?: string;
  source_event_type?: string | null;
  source_event_id?: string | null;
  correlation_id?: string | null;
  delivery_status: string;
  delivery_attempts?: number;
  failure_reason?: string | null;
  acknowledgement_status: string;
  created_at: string;
  sent_at?: string | null;
  acknowledged_at?: string | null;
}

export interface NotificationStatusSummary {
  critical_alerts_pending: number;
  total_notifications: number;
  by_severity: Record<string, number>;
  deliveries: Record<string, number>;
  generated_at?: string;
}

/* ---------- G10: Reportes Operativos ---------- */
export type ReportRange = 'ALL' | 'HOY' | 'SEMANA_ACTUAL' | 'MES_ACTUAL' | 'PERSONALIZADO';

export interface ExecutiveReport {
  periodo?: {
    rango: string | null;
    fecha_desde: string | null;
    fecha_hasta: string | null;
    cubierto_por_eventos: boolean;
  };
  fuentes_no_disponibles: string[];
  fecha_generacion?: string;
  total_flota?: number | null;
  vehiculos_disponibles?: number | null;
  vehiculos_en_asignacion?: number | null;
  vehiculos_bloqueados?: number | null;
  vehiculos_en_mantenimiento?: number | null;
  vehiculos_inactivos_por_documentos?: number | null;
  porcentaje_disponibilidad_flota?: string | null;
  porcentaje_flota_operativa?: string | null;
  porcentaje_tiempo_disponible_periodo?: string | null;
  top_vehiculos_fuera_de_servicio?: Array<{ vehicle_id: string; horas: number; estado: string }> | null;
  ordenes_abiertas?: number | null;
  ordenes_preventivas?: number | null;
  ordenes_correctivas?: number | null;
  porcentaje_mantenimiento_preventivo?: string | null;
  tiempo_medio_reparacion_horas?: number | null;
  mantenimientos_completados_periodo?: {
    total?: number;
    PREVENTIVE?: number;
    CORRECTIVE?: number;
  } | null;
  top_vehiculos_mantenimiento?: Array<{ vehicle_id: string; ordenes: number }> | null;
  costo_total_combustible?: number | null;
  galones_totales?: number | null;
  registros_consumo_anomalo?: number | null;
  rendimiento_promedio_flota_km_gal?: number | null;
  top_vehiculos_costo?: Array<{ vehicle_id: string; costo: number }> | null;
  top_vehiculos_anomalias?: Array<{ vehicle_id: string; registros: number }> | null;
  distancia_total_recorrida_km?: number | null;
  rutas_en_curso?: number | null;
  asignaciones_pendientes?: number | null;
  km_recorridos_periodo?: number | null;
  incidentes_total?: number | null;
  incidentes_leves?: number | null;
  incidentes_graves?: number | null;
  top_vehiculos_incidentes?: Array<{ vehicle_id: string; leves: number; graves: number }> | null;
  alertas_criticas_pendientes?: number | null;
  alertas_por_severidad?: Record<string, number> | null;
  envios?: Record<string, number> | null;
  alertas_periodo_por_severidad?: Record<string, number> | null;
  envios_periodo?: Record<string, number> | null;
  tiempo_promedio_atencion_minutos?: {
    general?: number | null;
    INFO?: number | null;
    WARNING?: number | null;
    CRITICAL?: number | null;
  } | null;
  rutas_periodo?: { iniciadas?: number; finalizadas?: number; interrumpidas?: number } | null;
  duracion_promedio_ruta_minutos?: number | null;
  documentos_por_vencer_30d?: { total?: number; VEHICLE?: number; DRIVER?: number } | null;
  documentos_vencidos?: { total?: number; VEHICLE?: number; DRIVER?: number } | null;
}
