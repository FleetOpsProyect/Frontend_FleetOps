import { useCallback, useEffect, useMemo, useState, type FormEvent } from 'react';
import {
  FiEdit2,
  FiFilePlus,
  FiRefreshCw,
  FiRepeat,
  FiXCircle,
} from 'react-icons/fi';
import { useToast } from '../context/ToastContext';
import {
  cancelDocument,
  checkEntityCompliance,
  createDocument,
  listDocuments,
  patchDocument,
  renewDocument,
} from '../services/documentsApi';
import type {
  ComplianceResponse,
  DocumentOwnerType,
  DocumentType,
  FleetDocument,
  NormalizedApiError,
} from '../types/domain';
import { normalizeApiError } from '../utils/errorHandler';
import { formatDate, getDocumentTypeLabel, getTodayDateInput } from '../utils/formatters';
import { isValidDateRange } from '../utils/validators';
import { AlertBanner } from './AlertBanner';
import { Button } from './Button';
import { CustomSelect } from './CustomSelect';
import { Input } from './Input';
import { LoadingState } from './LoadingState';
import { Modal } from './Modal';
import { StatusText } from './StatusText';
import { TextArea } from './TextArea';

const VEHICLE_REQUIRED_TYPES: DocumentType[] = [
  'SOAT',
  'TECHNICAL_INSPECTION',
  'PROPERTY_CARD',
];

const DRIVER_REQUIRED_TYPES: DocumentType[] = ['DRIVER_LICENSE'];

const LICENSE_CATEGORIES = [
  { value: 'A2', label: 'A2' },
  { value: 'B1', label: 'B1' },
  { value: 'B2', label: 'B2' },
  { value: 'C1', label: 'C1' },
  { value: 'C2', label: 'C2' },
  { value: 'C3', label: 'C3' },
];

interface EntityDocumentsPanelProps {
  ownerType: DocumentOwnerType;
  ownerId: string;
  ownerLabel: string;
  canEdit?: boolean;
  onDocumentsChanged?: () => void;
}

type DocActionMode =
  | { kind: 'create'; docType: DocumentType }
  | { kind: 'edit'; doc: FleetDocument }
  | { kind: 'renew'; doc: FleetDocument }
  | { kind: 'cancel'; doc: FleetDocument }
  | null;

export function EntityDocumentsPanel({
  ownerType,
  ownerId,
  ownerLabel,
  canEdit = true,
  onDocumentsChanged,
}: EntityDocumentsPanelProps) {
  const toast = useToast();
  const requiredTypes =
    ownerType === 'VEHICLE' ? VEHICLE_REQUIRED_TYPES : DRIVER_REQUIRED_TYPES;

  const [documents, setDocuments] = useState<FleetDocument[]>([]);
  const [compliance, setCompliance] = useState<ComplianceResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<NormalizedApiError | null>(null);

  const [action, setAction] = useState<DocActionMode>(null);
  const [form, setForm] = useState({
    document_number: '',
    issuing_entity: '',
    issue_date: getTodayDateInput(0),
    expiration_date: getTodayDateInput(365),
    license_category: 'C1',
    cancel_reason: '',
  });
  const [formErrors, setFormErrors] = useState<Record<string, string>>({});
  const [submitting, setSubmitting] = useState(false);

  const loadData = useCallback(async () => {
    if (!ownerId) return;
    setLoading(true);
    setError(null);
    const [docsRes, compRes] = await Promise.allSettled([
      listDocuments({ owner_type: ownerType, owner_id: ownerId, page: 0, size: 50 }),
      checkEntityCompliance(ownerType, ownerId),
    ]);

    if (docsRes.status === 'fulfilled') {
      setDocuments(docsRes.value.items);
    } else {
      setDocuments([]);
      setError(normalizeApiError(docsRes.reason));
    }

    if (compRes.status === 'fulfilled') {
      setCompliance(compRes.value);
    } else {
      setCompliance(null);
    }
    setLoading(false);
  }, [ownerType, ownerId]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  // Documento vigente/activo más reciente por cada tipo obligatorio
  const activeByType = useMemo(() => {
    const map: Partial<Record<DocumentType, FleetDocument>> = {};
    for (const type of requiredTypes) {
      const matching = documents.filter(
        (d) =>
          d.document_type === type &&
          !['REPLACED', 'CANCELLED'].includes((d.status ?? '').toUpperCase()),
      );
      if (matching.length > 0) {
        map[type] = matching[0];
      }
    }
    return map;
  }, [documents, requiredTypes]);

  const historicDocs = useMemo(
    () =>
      documents.filter((d) => ['REPLACED', 'CANCELLED'].includes((d.status ?? '').toUpperCase())),
    [documents],
  );

  const openCreate = (docType: DocumentType) => {
    setForm({
      document_number: '',
      issuing_entity: '',
      issue_date: getTodayDateInput(0),
      expiration_date: docType === 'PROPERTY_CARD' ? '' : getTodayDateInput(365),
      license_category: 'C1',
      cancel_reason: '',
    });
    setFormErrors({});
    setAction({ kind: 'create', docType });
  };

  const openEdit = (doc: FleetDocument) => {
    setForm({
      document_number: doc.document_number ?? '',
      issuing_entity: doc.issuing_entity ?? '',
      issue_date: doc.issue_date ?? getTodayDateInput(0),
      expiration_date: doc.expiration_date ?? '',
      license_category: doc.license_category || 'C1',
      cancel_reason: '',
    });
    setFormErrors({});
    setAction({ kind: 'edit', doc });
  };

  const openRenew = (doc: FleetDocument) => {
    setForm({
      document_number: '',
      issuing_entity: doc.issuing_entity ?? '',
      issue_date: getTodayDateInput(0),
      expiration_date: getTodayDateInput(365),
      license_category: doc.license_category || 'C1',
      cancel_reason: '',
    });
    setFormErrors({});
    setAction({ kind: 'renew', doc });
  };

  const openCancel = (doc: FleetDocument) => {
    setForm((prev) => ({ ...prev, cancel_reason: '' }));
    setFormErrors({});
    setAction({ kind: 'cancel', doc });
  };

  const handleSubmitAction = async (event: FormEvent) => {
    event.preventDefault();
    if (!action) return;

    const errors: Record<string, string> = {};
    if (action.kind === 'cancel') {
      if (form.cancel_reason.trim().length < 10) {
        errors.cancel_reason = 'El motivo debe tener al menos 10 caracteres.';
      }
    } else {
      const docType = action.kind === 'create' ? action.docType : action.doc.document_type;
      if (!form.document_number.trim()) {
        errors.document_number = 'Ingresa el número de documento.';
      }
      if (!form.issuing_entity.trim()) {
        errors.issuing_entity = 'Indica la entidad emisora.';
      }
      if (!form.issue_date) {
        errors.issue_date = 'Selecciona la fecha de expedición.';
      }
      if (docType !== 'PROPERTY_CARD') {
        if (!form.expiration_date) {
          errors.expiration_date = 'La fecha de vencimiento es obligatoria.';
        } else if (form.issue_date && !isValidDateRange(form.issue_date, form.expiration_date, false)) {
          errors.expiration_date = 'El vencimiento debe ser posterior a la expedición.';
        }
      }
      if (docType === 'DRIVER_LICENSE' && !form.license_category) {
        errors.license_category = 'Selecciona la categoría de licencia.';
      }
    }

    setFormErrors(errors);
    if (Object.keys(errors).length > 0) return;

    setSubmitting(true);
    try {
      if (action.kind === 'create') {
        await createDocument({
          document_type: action.docType,
          owner_type: ownerType,
          owner_id: ownerId,
          document_number: form.document_number.trim(),
          issuing_entity: form.issuing_entity.trim(),
          issue_date: form.issue_date,
          expiration_date:
            action.docType === 'PROPERTY_CARD' ? undefined : form.expiration_date,
          license_category:
            action.docType === 'DRIVER_LICENSE' ? form.license_category : undefined,
        });
        toast.success('Documento agregado', `${getDocumentTypeLabel(action.docType)} registrado.`);
      } else if (action.kind === 'edit') {
        await patchDocument(action.doc.document_id, {
          document_number: form.document_number.trim(),
          issuing_entity: form.issuing_entity.trim(),
          issue_date: form.issue_date,
          expiration_date:
            action.doc.document_type === 'PROPERTY_CARD' ? undefined : form.expiration_date,
          license_category:
            action.doc.document_type === 'DRIVER_LICENSE' ? form.license_category : undefined,
        });
        toast.success('Documento actualizado');
      } else if (action.kind === 'renew') {
        await renewDocument(action.doc.document_id, {
          document_number: form.document_number.trim(),
          issuing_entity: form.issuing_entity.trim(),
          issue_date: form.issue_date,
          expiration_date: form.expiration_date,
          license_category:
            action.doc.document_type === 'DRIVER_LICENSE' ? form.license_category : undefined,
        });
        toast.success('Documento renovado', 'El anterior pasó a estado Reemplazado.');
      } else if (action.kind === 'cancel') {
        await cancelDocument(action.doc.document_id, form.cancel_reason.trim());
        toast.success('Documento anulado', 'Conservado en el historial de auditoría.');
      }

      setAction(null);
      await loadData();
      onDocumentsChanged?.();
    } catch (err) {
      const normalized = normalizeApiError(err);
      setFormErrors((prev) => ({ ...prev, ...normalized.fields }));
      toast.error('No se pudo completar la operación', normalized.message);
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) {
    return <LoadingState variant="spinner" label="Consultando documentación…" />;
  }

  return (
    <div className="space-y-4">
      {error ? (
        <AlertBanner
          variant={error.isServiceUnavailable ? 'warning' : 'error'}
          title="No se pudo consultar la documentación"
          message={error.message}
          onRetry={loadData}
        />
      ) : null}

      {/* Resumen de cumplimiento */}
      <div className="flex flex-col gap-2 rounded-lg border border-slate-200 bg-slate-50/80 p-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="min-w-0">
          <p className="text-xs font-semibold text-slate-900">{ownerLabel}</p>
          {compliance ? (
            <p className="mt-0.5 text-xs text-slate-500">
              Evaluado al {formatDate(compliance.evaluated_on)}
              {compliance.missing_documents.length > 0
                ? ` · Pendientes: ${compliance.missing_documents.map(getDocumentTypeLabel).join(', ')}`
                : ' · Toda la documentación obligatoria está al día'}
            </p>
          ) : (
            <p className="mt-0.5 text-xs text-slate-500">
              {ownerType === 'VEHICLE'
                ? 'Auditoría de SOAT, Revisión tecnomecánica y Tarjeta de propiedad.'
                : 'Control de vigencia y categoría de la licencia de conducción.'}
            </p>
          )}
        </div>
        <div className="flex items-center gap-2 shrink-0">
          {compliance ? (
            <StatusText
              label={compliance.compliant ? 'Cumple' : 'Incompleto / vencido'}
              tone={compliance.compliant ? 'positive' : 'danger'}
            />
          ) : null}
          <Button
            variant="secondary"
            size="sm"
            onClick={loadData}
            icon={<FiRefreshCw className="h-3.5 w-3.5" />}
          >
            Actualizar
          </Button>
        </div>
      </div>

      {/* Tarjetas por cada tipo de documento obligatorio */}
      <div
        className={`grid grid-cols-1 gap-3 ${
          requiredTypes.length > 1 ? 'md:grid-cols-3' : ''
        }`}
      >
        {requiredTypes.map((docType) => {
          const doc = activeByType[docType];
          return (
            <article
              key={docType}
              className="flex flex-col justify-between gap-3 rounded-lg border border-slate-200 bg-white p-4"
            >
              <div className="space-y-2.5">
                <div className="flex items-start justify-between gap-2">
                  <h3 className="text-xs font-semibold text-slate-900">
                    {getDocumentTypeLabel(docType)}
                  </h3>
                  {doc ? (
                    <StatusText status={doc.status} />
                  ) : (
                    <StatusText label="Sin registrar" tone="danger" />
                  )}
                </div>

                {doc ? (
                  <dl className="space-y-1.5 text-xs">
                    <div className="flex items-baseline justify-between gap-2">
                      <dt className="text-slate-500">Número</dt>
                      <dd className="font-medium text-slate-900 tabular-nums text-right truncate">
                        {doc.document_number}
                      </dd>
                    </div>
                    <div className="flex items-baseline justify-between gap-2">
                      <dt className="text-slate-500">Entidad</dt>
                      <dd className="text-slate-700 text-right truncate">{doc.issuing_entity}</dd>
                    </div>
                    {doc.license_category ? (
                      <div className="flex items-baseline justify-between gap-2">
                        <dt className="text-slate-500">Categoría</dt>
                        <dd className="font-medium text-slate-800">{doc.license_category}</dd>
                      </div>
                    ) : null}
                    <div className="flex items-baseline justify-between gap-2">
                      <dt className="text-slate-500">Expedición</dt>
                      <dd className="text-slate-700 tabular-nums">{formatDate(doc.issue_date)}</dd>
                    </div>
                    {docType !== 'PROPERTY_CARD' ? (
                      <div className="flex items-baseline justify-between gap-2">
                        <dt className="text-slate-500">Vencimiento</dt>
                        <dd className="text-slate-800 tabular-nums text-right">
                          {formatDate(doc.expiration_date)}
                          {typeof doc.days_remaining === 'number' ? (
                            <span className="block text-[11px] text-slate-500">
                              {doc.days_remaining >= 0
                                ? `${doc.days_remaining} días restantes`
                                : `Vencido hace ${Math.abs(doc.days_remaining)} días`}
                            </span>
                          ) : null}
                        </dd>
                      </div>
                    ) : null}
                  </dl>
                ) : (
                  <p className="text-xs text-slate-500">
                    Este documento obligatorio aún no tiene registro activo.
                  </p>
                )}
              </div>

              {canEdit ? (
                <div className="flex flex-wrap items-center gap-1.5 border-t border-slate-100 pt-3">
                  {!doc ? (
                    <Button
                      size="sm"
                      onClick={() => openCreate(docType)}
                      className="w-full"
                      icon={<FiFilePlus className="h-3.5 w-3.5" />}
                    >
                      Agregar
                    </Button>
                  ) : (
                    <>
                      <Button
                        variant="secondary"
                        size="sm"
                        onClick={() => openEdit(doc)}
                        icon={<FiEdit2 className="h-3 w-3" />}
                      >
                        Editar
                      </Button>
                      {docType !== 'PROPERTY_CARD' ? (
                        <Button
                          variant="secondary"
                          size="sm"
                          onClick={() => openRenew(doc)}
                          icon={<FiRepeat className="h-3 w-3 text-[#15803D]" />}
                        >
                          Renovar
                        </Button>
                      ) : null}
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => openCancel(doc)}
                        className="text-red-700 hover:bg-red-50 hover:text-red-800"
                        icon={<FiXCircle className="h-3 w-3" />}
                      >
                        Anular
                      </Button>
                    </>
                  )}
                </div>
              ) : null}
            </article>
          );
        })}
      </div>

      {/* Historial documental (reemplazados / anulados) */}
      {historicDocs.length > 0 ? (
        <details className="rounded-lg border border-slate-200 bg-white">
          <summary className="cursor-pointer px-4 py-2.5 text-xs font-medium text-slate-700 select-none hover:bg-slate-50">
            Historial de documentos anteriores ({historicDocs.length})
          </summary>
          <ul className="divide-y divide-slate-100 border-t border-slate-100">
            {historicDocs.map((doc) => (
              <li
                key={doc.document_id}
                className="flex flex-wrap items-center justify-between gap-2 px-4 py-2.5 text-xs"
              >
                <div className="min-w-0">
                  <p className="font-medium text-slate-800">
                    {getDocumentTypeLabel(doc.document_type)} · {doc.document_number}
                  </p>
                  <p className="text-[11px] text-slate-500">
                    {doc.issuing_entity}
                    {doc.expiration_date ? ` · Vencía ${formatDate(doc.expiration_date)}` : ''}
                  </p>
                </div>
                <StatusText status={doc.status} />
              </li>
            ))}
          </ul>
        </details>
      ) : null}

      {/* Modal unificado de Agregar / Editar / Renovar / Anular */}
      <Modal
        open={Boolean(action)}
        onClose={() => setAction(null)}
        title={
          action?.kind === 'create'
            ? `Agregar ${getDocumentTypeLabel(action.docType)}`
            : action?.kind === 'edit'
              ? `Editar ${getDocumentTypeLabel(action.doc.document_type)}`
              : action?.kind === 'renew'
                ? `Renovar ${getDocumentTypeLabel(action.doc.document_type)}`
                : action?.kind === 'cancel'
                  ? `Anular ${getDocumentTypeLabel(action.doc.document_type)}`
                  : ''
        }
        subtitle={ownerLabel}
        size={action?.kind === 'cancel' ? 'sm' : 'md'}
        footer={
          <>
            <Button variant="secondary" onClick={() => setAction(null)} disabled={submitting}>
              Cancelar
            </Button>
            <Button
              type="submit"
              form="entity-doc-action-form"
              variant={action?.kind === 'cancel' ? 'danger' : 'primary'}
              loading={submitting}
            >
              {action?.kind === 'create'
                ? 'Guardar documento'
                : action?.kind === 'edit'
                  ? 'Guardar cambios'
                  : action?.kind === 'renew'
                    ? 'Confirmar renovación'
                    : 'Confirmar anulación'}
            </Button>
          </>
        }
      >
        <form id="entity-doc-action-form" onSubmit={handleSubmitAction} noValidate className="space-y-4">
          {action?.kind === 'cancel' ? (
            <>
              <p className="text-xs leading-relaxed text-slate-600">
                El documento <strong>{action.doc.document_number}</strong> quedará marcado como{' '}
                <strong>Anulado</strong> en el historial de auditoría.
              </p>
              <TextArea
                label="Motivo de anulación (mínimo 10 caracteres)"
                name="cancelReason"
                value={form.cancel_reason}
                onChange={(e) => setForm((p) => ({ ...p, cancel_reason: e.target.value }))}
                placeholder="Ej. Registrado con fecha de vencimiento incorrecta…"
                error={formErrors.cancel_reason}
                required
              />
            </>
          ) : action ? (
            <>
              <Input
                label="Número de documento / póliza"
                name="entityDocNumber"
                placeholder="Ej. SOAT-2026-0045…"
                value={form.document_number}
                onChange={(e) => setForm((p) => ({ ...p, document_number: e.target.value }))}
                error={formErrors.document_number}
                required
              />
              <Input
                label="Entidad emisora"
                name="entityDocIssuer"
                placeholder="Ej. Seguros Sura / Secretaría de Movilidad…"
                value={form.issuing_entity}
                onChange={(e) => setForm((p) => ({ ...p, issuing_entity: e.target.value }))}
                error={formErrors.issuing_entity}
                required
              />
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <Input
                  label="Fecha de expedición"
                  name="entityDocIssueDate"
                  type="date"
                  value={form.issue_date}
                  onChange={(e) => setForm((p) => ({ ...p, issue_date: e.target.value }))}
                  error={formErrors.issue_date}
                  required
                />
                {(action.kind === 'create' ? action.docType : action.doc.document_type) !==
                'PROPERTY_CARD' ? (
                  <Input
                    label="Fecha de vencimiento"
                    name="entityDocExpDate"
                    type="date"
                    value={form.expiration_date}
                    onChange={(e) => setForm((p) => ({ ...p, expiration_date: e.target.value }))}
                    error={formErrors.expiration_date}
                    required
                  />
                ) : null}
              </div>
              {(action.kind === 'create' ? action.docType : action.doc.document_type) ===
              'DRIVER_LICENSE' ? (
                <CustomSelect
                  label="Categoría de licencia"
                  value={form.license_category}
                  options={LICENSE_CATEGORIES}
                  onChange={(v) => setForm((p) => ({ ...p, license_category: v }))}
                  error={formErrors.license_category}
                  required
                />
              ) : null}
            </>
          ) : null}
        </form>
      </Modal>
    </div>
  );
}
