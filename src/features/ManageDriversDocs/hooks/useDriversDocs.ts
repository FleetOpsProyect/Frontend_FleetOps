import { useCallback, useEffect, useState, type FormEvent } from 'react';
import { useAuth } from '../../../shared/context/AuthContext';
import { useToast } from '../../../shared/context/ToastContext';
import type {
  ComplianceResponse,
  DocumentOwnerType,
  Driver,
  ExpiringDocumentItem,
  FleetDocument,
  NormalizedApiError,
} from '../../../shared/types/domain';
import { normalizeApiError } from '../../../shared/utils/errorHandler';
import { getTodayDateInput } from '../../../shared/utils/formatters';
import { isValidUuid } from '../../../shared/utils/validators';
import {
  cancelDocument,
  checkEntityCompliance,
  createDocument,
  createDriver,
  listDocuments,
  listDrivers,
  listExpiringDocuments,
  releaseDriverMedicalHold,
  renewDocument,
  updateDriver,
} from '../services/driversDocsService';
import { validateDocumentForm, validateDriverForm } from '../utils/driversDocsValidation';

export type DriversDocsTab = 'drivers' | 'documents' | 'compliance';

export function useDriversDocs() {
  const { session } = useAuth();
  const toast = useToast();
  const canEdit = session?.role === 'FLEET_ADMIN';

  const [activeTab, setActiveTab] = useState<DriversDocsTab>('drivers');

  // Conductores state
  const [drivers, setDrivers] = useState<Driver[]>([]);
  const [driversPage, setDriversPage] = useState(0);
  const [driversTotal, setDriversTotal] = useState(0);
  const [driverStatusFilter, setDriverStatusFilter] = useState('ALL');
  const [driverValidUntil, setDriverValidUntil] = useState('');
  const [loadingDrivers, setLoadingDrivers] = useState(true);
  const [driversError, setDriversError] = useState<NormalizedApiError | null>(null);

  const [driverModalMode, setDriverModalMode] = useState<'create' | 'edit' | null>(null);
  const [editingDriver, setEditingDriver] = useState<Driver | null>(null);
  const [driverForm, setDriverForm] = useState({
    full_name: '',
    document_number: '',
    email: '',
    phone: '',
  });
  const [driverFormErrors, setDriverFormErrors] = useState<Record<string, string>>({});
  const [savingDriver, setSavingDriver] = useState(false);

  const [medicalTarget, setMedicalTarget] = useState<Driver | null>(null);
  const [medicalNotes, setMedicalNotes] = useState('');
  const [releasingMedical, setReleasingMedical] = useState(false);

  // Documentos state
  const [documents, setDocuments] = useState<FleetDocument[]>([]);
  const [docsPage, setDocsPage] = useState(0);
  const [docsTotal, setDocsTotal] = useState(0);
  const [docOwnerFilter, setDocOwnerFilter] = useState('ALL');
  const [docTypeFilter, setDocTypeFilter] = useState('ALL');
  const [docStatusFilter, setDocStatusFilter] = useState('ALL');
  const [loadingDocs, setLoadingDocs] = useState(false);
  const [docsError, setDocsError] = useState<NormalizedApiError | null>(null);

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

  const [renewTarget, setRenewTarget] = useState<FleetDocument | null>(null);
  const [renewForm, setRenewForm] = useState({
    document_number: '',
    issuing_entity: '',
    issue_date: getTodayDateInput(0),
    expiration_date: getTodayDateInput(365),
    license_category: 'C1',
  });
  const [renewing, setRenewing] = useState(false);

  const [cancelDocTarget, setCancelDocTarget] = useState<FleetDocument | null>(null);
  const [cancelReason, setCancelReason] = useState('');
  const [cancellingDoc, setCancellingDoc] = useState(false);

  // Expiring & compliance
  const [horizonDays, setHorizonDays] = useState('30');
  const [expiringDocs, setExpiringDocs] = useState<ExpiringDocumentItem[]>([]);
  const [loadingExpiring, setLoadingExpiring] = useState(false);
  const [expiringError, setExpiringError] = useState<NormalizedApiError | null>(null);

  const [complianceOwnerType, setComplianceOwnerType] = useState<DocumentOwnerType>('VEHICLE');
  const [complianceOwnerId, setComplianceOwnerId] = useState('');
  const [complianceResult, setComplianceResult] = useState<ComplianceResponse | null>(null);
  const [checkingCompliance, setCheckingCompliance] = useState(false);

  const loadDrivers = useCallback(async () => {
    setLoadingDrivers(true);
    setDriversError(null);
    try {
      const res = await listDrivers({
        status: driverStatusFilter,
        valid_until: driverValidUntil || undefined,
        page: driversPage,
        size: 15,
      });
      setDrivers(res.items);
      setDriversTotal(res.total);
    } catch (err) {
      setDriversError(normalizeApiError(err));
    } finally {
      setLoadingDrivers(false);
    }
  }, [driverStatusFilter, driverValidUntil, driversPage]);

  const loadDocuments = useCallback(async () => {
    setLoadingDocs(true);
    setDocsError(null);
    try {
      const res = await listDocuments({
        owner_type: docOwnerFilter,
        document_type: docTypeFilter,
        status: docStatusFilter,
        page: docsPage,
        size: 15,
      });
      setDocuments(res.items);
      setDocsTotal(res.total);
    } catch (err) {
      setDocsError(normalizeApiError(err));
    } finally {
      setLoadingDocs(false);
    }
  }, [docOwnerFilter, docTypeFilter, docStatusFilter, docsPage]);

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
    loadDrivers();
  }, [loadDrivers]);

  useEffect(() => {
    if (activeTab === 'documents') loadDocuments();
    if (activeTab === 'compliance') loadExpiring();
  }, [activeTab, loadDocuments, loadExpiring]);

  const openCreateDriver = () => {
    setEditingDriver(null);
    setDriverForm({ full_name: '', document_number: '', email: '', phone: '' });
    setDriverFormErrors({});
    setDriverModalMode('create');
  };

  const openEditDriver = (driver: Driver) => {
    setEditingDriver(driver);
    setDriverForm({
      full_name: driver.full_name,
      document_number: driver.document_number,
      email: driver.email,
      phone: driver.phone ?? '',
    });
    setDriverFormErrors({});
    setDriverModalMode('edit');
  };

  const handleSaveDriver = async (event: FormEvent) => {
    event.preventDefault();
    const isCreate = driverModalMode === 'create';
    const errors = validateDriverForm(driverForm, isCreate);
    setDriverFormErrors(errors);
    if (Object.keys(errors).length > 0) return;

    setSavingDriver(true);
    try {
      if (isCreate) {
        await createDriver({
          full_name: driverForm.full_name.trim(),
          document_number: driverForm.document_number.trim(),
          email: driverForm.email.trim(),
          phone: driverForm.phone.trim() || undefined,
        });
        toast.success('Conductor registrado', 'Estado inicial Activo asignado correctamente.');
      } else if (editingDriver) {
        await updateDriver(editingDriver.id, {
          full_name: driverForm.full_name.trim(),
          email: driverForm.email.trim(),
          phone: driverForm.phone.trim() || undefined,
        });
        toast.success('Datos de conductor actualizados');
      }
      setDriverModalMode(null);
      await loadDrivers();
    } catch (err) {
      const normalized = normalizeApiError(err);
      setDriverFormErrors((p) => ({ ...p, ...normalized.fields }));
      toast.error('No se pudo guardar el conductor', normalized.message);
    } finally {
      setSavingDriver(false);
    }
  };

  const handleConfirmMedicalRelease = async () => {
    if (!medicalTarget) return;
    setReleasingMedical(true);
    try {
      const updated = await releaseDriverMedicalHold(medicalTarget.id, medicalNotes);
      toast.success(
        'Alta médica registrada',
        `${updated.full_name} ahora se encuentra en estado ${updated.status}.`,
      );
      setMedicalTarget(null);
      setMedicalNotes('');
      await loadDrivers();
    } catch (err) {
      toast.error('No se pudo registrar el alta médica', normalizeApiError(err).message);
    } finally {
      setReleasingMedical(false);
    }
  };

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
      toast.warning('Motivo demasiado corto', 'El motivo de anulación debe tener al menos 10 caracteres.');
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
      toast.warning('UUID inválido', 'Ingresa un UUID válido de vehículo o conductor.');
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

  return {
    canEdit,
    activeTab,
    setActiveTab,
    drivers,
    driversPage,
    setDriversPage,
    driversTotal,
    driverStatusFilter,
    setDriverStatusFilter: (v: string) => {
      setDriverStatusFilter(v);
      setDriversPage(0);
    },
    driverValidUntil,
    setDriverValidUntil: (v: string) => {
      setDriverValidUntil(v);
      setDriversPage(0);
    },
    loadingDrivers,
    driversError,
    loadDrivers,
    driverModalMode,
    setDriverModalMode,
    driverForm,
    setDriverForm,
    driverFormErrors,
    savingDriver,
    openCreateDriver,
    openEditDriver,
    handleSaveDriver,
    medicalTarget,
    setMedicalTarget,
    medicalNotes,
    setMedicalNotes,
    releasingMedical,
    handleConfirmMedicalRelease,
    documents,
    docsPage,
    setDocsPage,
    docsTotal,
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
    setComplianceOwnerType,
    complianceOwnerId,
    setComplianceOwnerId,
    complianceResult,
    checkingCompliance,
    handleCheckCompliance,
  };
}
