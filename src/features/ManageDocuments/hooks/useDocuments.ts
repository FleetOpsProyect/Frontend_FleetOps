import { useCallback, useEffect, useMemo, useState, type FormEvent } from 'react';
import { useAuth } from '../../../shared/context/AuthContext';
import { useToast } from '../../../shared/context/ToastContext';
import { useDebounce } from '../../../shared/hooks/useDebounce';
import type {
  ComplianceResponse,
  DocumentOwnerType,
  Driver,
  ExpiringDocumentItem,
  FleetDocument,
  NormalizedApiError,
  Vehicle,
} from '../../../shared/types/domain';
import { normalizeApiError } from '../../../shared/utils/errorHandler';
import { getTodayDateInput } from '../../../shared/utils/formatters';
import { fetchAllPages } from '../../../shared/utils/pagination';
import { isValidDateRange, isValidUuid } from '../../../shared/utils/validators';
import { listDrivers } from '../../ManageDriversDocs/services/driversDocsService';
import { listVehicles } from '../../ManageVehicles/services/vehiclesService';
import {
  cancelDocument,
  checkEntityCompliance,
  createDocument,
  listDocuments,
  listExpiringDocuments,
  patchDocument,
  renewDocument,
} from '../services/documentsService';
import { validateDocumentForm } from '../utils/documentsValidation';

export type DocumentsTab = 'documents' | 'compliance';

export function useDocuments() {
  const { session } = useAuth();
  const toast = useToast();
  const canEdit = session?.role === 'FLEET_ADMIN';

  const [activeTab, setActiveTab] = useState<DocumentsTab>('documents');

  const [vehiclesCatalog, setVehiclesCatalog] = useState<Vehicle[]>([]);
  const [driversCatalog, setDriversCatalog] = useState<Driver[]>([]);

  // Documentos
  const [documents, setDocuments] = useState<FleetDocument[]>([]);
  const [docsPage, setDocsPage] = useState(0);
  const [docsTotal, setDocsTotal] = useState(0);
  const [docOwnerFilter, setDocOwnerFilter] = useState('ALL');
  const [docTypeFilter, setDocTypeFilter] = useState('ALL');
  const [docStatusFilter, setDocStatusFilter] = useState('ALL');
  const [docSearch, setDocSearch] = useState('');
  const debouncedDocSearch = useDebounce(docSearch, 200);
  const isDocSearching = debouncedDocSearch.trim().length > 0;
  const [loadingDocs, setLoadingDocs] = useState(true);
  const [docsError, setDocsError] = useState<NormalizedApiError | null>(null);

  // Crear
  const [docModalOpen, setDocModalOpen] = useState(false);
  const [docForm, setDocForm] = useState({
    document_type: 'SOAT',
    owner_id: '',
    document_number: '',
    issuing_entity: '',
    issue_date: getTodayDateInput(0),
    expiration_date: getTodayDateInput(365),
    license_category: 'C1',
  });
  const [docFormErrors, setDocFormErrors] = useState<Record<string, string>>({});
  const [savingDoc, setSavingDoc] = useState(false);

  // Editar
  const [editTarget, setEditTarget] = useState<FleetDocument | null>(null);
  const [editForm, setEditForm] = useState({
    document_number: '',
    issuing_entity: '',
    issue_date: getTodayDateInput(0),
    expiration_date: getTodayDateInput(365),
    license_category: 'C1',
  });
  const [editErrors, setEditErrors] = useState<Record<string, string>>({});
  const [savingEdit, setSavingEdit] = useState(false);

  // Renovar
  const [renewTarget, setRenewTarget] = useState<FleetDocument | null>(null);
  const [renewForm, setRenewForm] = useState({
    document_number: '',
    issuing_entity: '',
    issue_date: getTodayDateInput(0),
    expiration_date: getTodayDateInput(365),
    license_category: 'C1',
  });
  const [renewing, setRenewing] = useState(false);

  // Anular
  const [cancelDocTarget, setCancelDocTarget] = useState<FleetDocument | null>(null);
  const [cancelReason, setCancelReason] = useState('');
  const [cancellingDoc, setCancellingDoc] = useState(false);

  // Por vencer & cumplimiento
  const [horizonDays, setHorizonDays] = useState('30');
  const [expiringDocs, setExpiringDocs] = useState<ExpiringDocumentItem[]>([]);
  const [loadingExpiring, setLoadingExpiring] = useState(false);
  const [expiringError, setExpiringError] = useState<NormalizedApiError | null>(null);

  const [complianceOwnerType, setComplianceOwnerType] = useState<DocumentOwnerType>('VEHICLE');
  const [complianceOwnerId, setComplianceOwnerId] = useState('');
  const [complianceResult, setComplianceResult] = useState<ComplianceResponse | null>(null);
  const [checkingCompliance, setCheckingCompliance] = useState(false);

  useEffect(() => {
    let active = true;
    Promise.allSettled([
      fetchAllPages((p, s) => listVehicles({ page: p, size: s }), { pageSize: 100 }),
      fetchAllPages((p, s) => listDrivers({ page: p, size: s }), { pageSize: 100 }),
    ]).then(([vRes, dRes]) => {
      if (!active) return;
      if (vRes.status === 'fulfilled') setVehiclesCatalog(vRes.value);
      if (dRes.status === 'fulfilled') setDriversCatalog(dRes.value);
    });
    return () => {
      active = false;
    };
  }, []);

  const loadDocuments = useCallback(async () => {
    setLoadingDocs(true);
    setDocsError(null);
    try {
      if (isDocSearching) {
        const all = await fetchAllPages(
          (p, s) =>
            listDocuments({
              owner_type: docOwnerFilter,
              document_type: docTypeFilter,
              status: docStatusFilter,
              page: p,
              size: s,
            }),
          { pageSize: 100 },
        );
        setDocuments(all);
        setDocsTotal(all.length);
      } else {
        const res = await listDocuments({
          owner_type: docOwnerFilter,
          document_type: docTypeFilter,
          status: docStatusFilter,
          page: docsPage,
          size: 15,
        });
        setDocuments(res.items);
        setDocsTotal(res.total);
      }
    } catch (err) {
      setDocsError(normalizeApiError(err));
    } finally {
      setLoadingDocs(false);
    }
  }, [docOwnerFilter, docTypeFilter, docStatusFilter, docsPage, isDocSearching]);

  const loadExpiring = useCallback(async () => {
    setLoadingExpiring(true);
    setExpiringError(null);
    try {
      const list = await listExpiringDocuments(Number(horizonDays));
      setExpiringDocs(list);
    } catch (err) {
      setExpiringError(normalizeApiError(err));
    } finally {
      setLoadingExpiring(false);
    }
  }, [horizonDays]);

  useEffect(() => {
    if (activeTab === 'documents') loadDocuments();
    if (activeTab === 'compliance') loadExpiring();
  }, [activeTab, loadDocuments, loadExpiring]);

  const handleSaveDocument = async (event: FormEvent) => {
    event.preventDefault();
    const errors = validateDocumentForm(docForm);
    setDocFormErrors(errors);
    if (Object.keys(errors).length > 0) return;

    const ownerType: DocumentOwnerType =
      docForm.document_type === 'DRIVER_LICENSE' ? 'DRIVER' : 'VEHICLE';

    setSavingDoc(true);
    try {
      await createDocument({
        document_type: docForm.document_type,
        owner_type: ownerType,
        owner_id: docForm.owner_id.trim(),
        document_number: docForm.document_number.trim(),
        issuing_entity: docForm.issuing_entity.trim(),
        issue_date: docForm.issue_date,
        expiration_date:
          docForm.document_type === 'PROPERTY_CARD' ? undefined : docForm.expiration_date,
        license_category:
          docForm.document_type === 'DRIVER_LICENSE' ? docForm.license_category : undefined,
      });
      toast.success('Documento registrado', 'La vigencia fue calculada correctamente.');
      setDocModalOpen(false);
      await loadDocuments();
    } catch (err) {
      const normalized = normalizeApiError(err);
      setDocFormErrors((p) => ({ ...p, ...normalized.fields }));
      toast.error('No se pudo registrar el documento', normalized.message);
    } finally {
      setSavingDoc(false);
    }
  };

  const openEditDoc = (doc: FleetDocument) => {
    setEditTarget(doc);
    setEditForm({
      document_number: doc.document_number ?? '',
      issuing_entity: doc.issuing_entity ?? '',
      issue_date: doc.issue_date ?? getTodayDateInput(0),
      expiration_date: doc.expiration_date ?? '',
      license_category: doc.license_category || 'C1',
    });
    setEditErrors({});
  };

  const handleSaveEdit = async (event: FormEvent) => {
    event.preventDefault();
    if (!editTarget) return;
    const errors: Record<string, string> = {};
    if (!editForm.document_number.trim()) errors.document_number = 'Ingresa el número de documento.';
    if (!editForm.issuing_entity.trim()) errors.issuing_entity = 'Indica la entidad emisora.';
    if (!editForm.issue_date) errors.issue_date = 'Selecciona la fecha de expedición.';
    if (editTarget.document_type !== 'PROPERTY_CARD') {
      if (!editForm.expiration_date) {
        errors.expiration_date = 'La fecha de vencimiento es obligatoria.';
      } else if (
        editForm.issue_date &&
        !isValidDateRange(editForm.issue_date, editForm.expiration_date, false)
      ) {
        errors.expiration_date = 'El vencimiento debe ser posterior a la expedición.';
      }
    }
    setEditErrors(errors);
    if (Object.keys(errors).length > 0) return;

    setSavingEdit(true);
    try {
      await patchDocument(editTarget.document_id, {
        document_number: editForm.document_number.trim(),
        issuing_entity: editForm.issuing_entity.trim(),
        issue_date: editForm.issue_date,
        expiration_date:
          editTarget.document_type === 'PROPERTY_CARD' ? undefined : editForm.expiration_date,
        license_category:
          editTarget.document_type === 'DRIVER_LICENSE' ? editForm.license_category : undefined,
      });
      toast.success('Documento actualizado');
      setEditTarget(null);
      await loadDocuments();
    } catch (err) {
      toast.error('No se pudo actualizar el documento', normalizeApiError(err).message);
    } finally {
      setSavingEdit(false);
    }
  };

  const openRenewDoc = (doc: FleetDocument) => {
    setRenewTarget(doc);
    setRenewForm({
      document_number: '',
      issuing_entity: doc.issuing_entity,
      issue_date: getTodayDateInput(0),
      expiration_date: getTodayDateInput(365),
      license_category: doc.license_category || 'C1',
    });
  };

  const handleRenewDoc = async (event: FormEvent) => {
    event.preventDefault();
    if (!renewTarget) return;
    setRenewing(true);
    try {
      await renewDocument(renewTarget.document_id, {
        document_number: renewForm.document_number.trim(),
        issuing_entity: renewForm.issuing_entity.trim(),
        issue_date: renewForm.issue_date,
        expiration_date: renewForm.expiration_date,
        license_category:
          renewTarget.document_type === 'DRIVER_LICENSE' ? renewForm.license_category : undefined,
      });
      toast.success('Documento renovado', 'El documento anterior pasó a estado Reemplazado.');
      setRenewTarget(null);
      await loadDocuments();
    } catch (err) {
      toast.error('No se pudo renovar el documento', normalizeApiError(err).message);
    } finally {
      setRenewing(false);
    }
  };

  const handleCancelDocument = async (event: FormEvent) => {
    event.preventDefault();
    if (!cancelDocTarget) return;
    if (cancelReason.trim().length < 10) {
      toast.warning(
        'Motivo demasiado corto',
        'El motivo de anulación debe tener al menos 10 caracteres.',
      );
      return;
    }
    setCancellingDoc(true);
    try {
      await cancelDocument(cancelDocTarget.document_id, cancelReason.trim());
      toast.success('Documento anulado', 'Se conservó en auditoría con estado Anulado.');
      setCancelDocTarget(null);
      setCancelReason('');
      await loadDocuments();
    } catch (err) {
      toast.error('No se pudo anular el documento', normalizeApiError(err).message);
    } finally {
      setCancellingDoc(false);
    }
  };

  const handleCheckCompliance = async (event: FormEvent) => {
    event.preventDefault();
    if (!isValidUuid(complianceOwnerId)) {
      toast.warning('Entidad inválida', 'Selecciona un vehículo o conductor válido.');
      return;
    }
    setCheckingCompliance(true);
    setComplianceResult(null);
    try {
      const res = await checkEntityCompliance(complianceOwnerType, complianceOwnerId.trim());
      setComplianceResult(res);
    } catch (err) {
      toast.error('No se pudo verificar el cumplimiento', normalizeApiError(err).message);
    } finally {
      setCheckingCompliance(false);
    }
  };

  const filteredDocs = useMemo(() => {
    const q = debouncedDocSearch.trim().toLowerCase();
    if (!q) return documents;
    return documents.filter((doc) => {
      const veh = vehiclesCatalog.find((v) => v.vehicle_id === doc.owner_id);
      const drv = driversCatalog.find((d) => d.id === doc.owner_id);
      const hay = [
        doc.document_number,
        doc.issuing_entity,
        doc.document_type,
        doc.owner_id,
        veh?.plate,
        veh?.brand,
        veh?.model,
        drv?.full_name,
        drv?.document_number,
      ]
        .filter(Boolean)
        .join(' ')
        .toLowerCase();
      return hay.includes(q);
    });
  }, [documents, debouncedDocSearch, vehiclesCatalog, driversCatalog]);

  const displayedDocs = useMemo(() => {
    if (!isDocSearching) return filteredDocs;
    const start = docsPage * 15;
    return filteredDocs.slice(start, start + 15);
  }, [filteredDocs, isDocSearching, docsPage]);

  const effectiveDocsTotal = isDocSearching ? filteredDocs.length : docsTotal;

  return {
    canEdit,
    activeTab,
    setActiveTab,
    vehiclesCatalog,
    driversCatalog,
    documents: displayedDocs,
    docsPage,
    setDocsPage,
    docsTotal: effectiveDocsTotal,
    docSearch,
    setDocSearch: (v: string) => {
      setDocSearch(v);
      setDocsPage(0);
    },
    docOwnerFilter,
    setDocOwnerFilter: (v: string) => {
      setDocOwnerFilter(v);
      setDocsPage(0);
    },
    docTypeFilter,
    setDocTypeFilter: (v: string) => {
      setDocTypeFilter(v);
      setDocsPage(0);
    },
    docStatusFilter,
    setDocStatusFilter: (v: string) => {
      setDocStatusFilter(v);
      setDocsPage(0);
    },
    loadingDocs,
    docsError,
    loadDocuments,
    docModalOpen,
    setDocModalOpen,
    docForm,
    setDocForm,
    docFormErrors,
    savingDoc,
    handleSaveDocument,
    editTarget,
    setEditTarget,
    editForm,
    setEditForm,
    editErrors,
    savingEdit,
    openEditDoc,
    handleSaveEdit,
    renewTarget,
    setRenewTarget,
    renewForm,
    setRenewForm,
    renewing,
    openRenewDoc,
    handleRenewDoc,
    cancelDocTarget,
    setCancelDocTarget,
    cancelReason,
    setCancelReason,
    cancellingDoc,
    handleCancelDocument,
    horizonDays,
    setHorizonDays,
    expiringDocs,
    loadingExpiring,
    expiringError,
    loadExpiring,
    complianceOwnerType,
    setComplianceOwnerType: (v: DocumentOwnerType) => {
      setComplianceOwnerType(v);
      setComplianceOwnerId('');
      setComplianceResult(null);
    },
    complianceOwnerId,
    setComplianceOwnerId,
    complianceResult,
    checkingCompliance,
    handleCheckCompliance,
  };
}
