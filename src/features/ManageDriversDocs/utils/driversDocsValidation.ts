import {
  isValidDateRange,
  isValidDriverDocNumber,
  isValidEmail,
  isValidUuid,
} from '../../../shared/utils/validators';

export const DRIVER_STATUS_OPTIONS = [
  { value: 'ALL', label: 'Todos los estados' },
  { value: 'ACTIVE', label: 'Activo' },
  { value: 'INACTIVE_EXPIRED_DOCUMENTS', label: 'Inactivo por documentos' },
  { value: 'MEDICAL_HOLD_INCIDENT', label: 'Incapacidad médica' },
];

export const DOC_TYPE_OPTIONS = [
  { value: 'SOAT', label: 'SOAT (Vehículo)' },
  { value: 'TECHNICAL_INSPECTION', label: 'Revisión tecnomecánica (Vehículo)' },
  { value: 'PROPERTY_CARD', label: 'Tarjeta de propiedad (Vehículo)' },
  { value: 'DRIVER_LICENSE', label: 'Licencia de conducción (Conductor)' },
];

export const DOC_TYPE_FILTER_OPTIONS = [
  { value: 'ALL', label: 'Todos los tipos' },
  ...DOC_TYPE_OPTIONS,
];

export const DOC_STATUS_FILTER_OPTIONS = [
  { value: 'ALL', label: 'Estados activos' },
  { value: 'VALID', label: 'Vigente' },
  { value: 'EXPIRING_SOON', label: 'Por vencer' },
  { value: 'EXPIRED', label: 'Vencido' },
  { value: 'REPLACED', label: 'Reemplazado' },
  { value: 'CANCELLED', label: 'Anulado' },
];

export const OWNER_TYPE_OPTIONS = [
  { value: 'ALL', label: 'Vehículos y conductores' },
  { value: 'VEHICLE', label: 'Solo vehículos' },
  { value: 'DRIVER', label: 'Solo conductores' },
];

export const HORIZON_OPTIONS = [
  { value: '15', label: 'Próximos 15 días' },
  { value: '30', label: 'Próximos 30 días' },
  { value: '60', label: 'Próximos 60 días' },
  { value: '90', label: 'Próximos 90 días' },
];

export const LICENSE_CATEGORIES = [
  { value: 'A2', label: 'A2' },
  { value: 'B1', label: 'B1' },
  { value: 'B2', label: 'B2' },
  { value: 'C1', label: 'C1' },
  { value: 'C2', label: 'C2' },
  { value: 'C3', label: 'C3' },
];

export function validateDriverForm(
  form: { full_name: string; document_number?: string; email: string; phone: string },
  isCreate: boolean,
): Record<string, string> {
  const errors: Record<string, string> = {};
  if (form.full_name.trim().length < 2) {
    errors.full_name = 'Ingresa el nombre completo del conductor.';
  }
  if (isCreate && !isValidDriverDocNumber(form.document_number ?? '')) {
    errors.document_number = 'El documento debe contener entre 6 y 10 dígitos numéricos.';
  }
  if (!isValidEmail(form.email)) {
    errors.email = 'Ingresa un correo electrónico válido.';
  }
  return errors;
}

export function validateDocumentForm(form: {
  document_type: string;
  owner_id: string;
  document_number: string;
  issuing_entity: string;
  issue_date: string;
  expiration_date: string;
  license_category: string;
}): Record<string, string> {
  const errors: Record<string, string> = {};
  if (!isValidUuid(form.owner_id)) {
    errors.owner_id = 'El identificador del propietario debe ser un UUID válido.';
  }
  if (!form.document_number.trim() || form.document_number.length > 50) {
    errors.document_number = 'Ingresa el número de documento (1 a 50 caracteres).';
  }
  if (!form.issuing_entity.trim() || form.issuing_entity.length > 150) {
    errors.issuing_entity = 'Indica la entidad emisora.';
  }
  if (!form.issue_date) {
    errors.issue_date = 'Selecciona la fecha de expedición.';
  }
  if (form.document_type !== 'PROPERTY_CARD') {
    if (!form.expiration_date) {
      errors.expiration_date = 'La fecha de vencimiento es obligatoria.';
    } else if (form.issue_date && !isValidDateRange(form.issue_date, form.expiration_date, false)) {
      errors.expiration_date = 'El vencimiento debe ser posterior a la fecha de expedición.';
    }
  }
  if (form.document_type === 'DRIVER_LICENSE' && !form.license_category) {
    errors.license_category = 'Selecciona la categoría de la licencia.';
  }
  return errors;
}
