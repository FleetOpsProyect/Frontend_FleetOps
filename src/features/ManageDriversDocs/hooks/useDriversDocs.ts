import { useCallback, useEffect, useMemo, useState, type FormEvent } from 'react';
import { useSearchParams } from 'react-router-dom';
import { useAuth } from '../../../shared/context/AuthContext';
import { useToast } from '../../../shared/context/ToastContext';
import { useDebounce } from '../../../shared/hooks/useDebounce';
import { listDocuments } from '../../../shared/services/documentsApi';
import type { Driver, FleetDocument, NormalizedApiError } from '../../../shared/types/domain';
import { normalizeApiError } from '../../../shared/utils/errorHandler';
import { fetchAllPages } from '../../../shared/utils/pagination';
import { savePasswordToLocalCache } from '../../ManageUsers/utils/usersUtils';
import {
  createDriver,
  getDriverDetail,
  listDrivers,
  provisionDriverCognito,
  releaseDriverMedicalHold,
  updateDriver,
  type ProvisionedDriverCredentials,
} from '../services/driversDocsService';
import { validateDriverForm } from '../utils/driversDocsValidation';

export function useDriversDocs() {
  const { session } = useAuth();
  const toast = useToast();
  const [searchParams, setSearchParams] = useSearchParams();
  const canEdit = session?.role === 'FLEET_ADMIN';

  const [drivers, setDrivers] = useState<Driver[]>([]);
  const [driversPage, setDriversPage] = useState(0);
  const [driversTotal, setDriversTotal] = useState(0);
  const [driverStatusFilter, setDriverStatusFilter] = useState('ALL');
  const [driverValidUntil, setDriverValidUntil] = useState('');
  const [driverSearch, setDriverSearch] = useState('');
  const debouncedSearch = useDebounce(driverSearch, 200);
  const isSearching = debouncedSearch.trim().length > 0;
  const [loadingDrivers, setLoadingDrivers] = useState(true);
  const [driversError, setDriversError] = useState<NormalizedApiError | null>(null);

  const [licenseByDriverId, setLicenseByDriverId] = useState<Record<string, FleetDocument>>({});
  const [docsTarget, setDocsTarget] = useState<Driver | null>(null);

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
  const [createdCredentials, setCreatedCredentials] =
    useState<ProvisionedDriverCredentials | null>(null);

  const [medicalTarget, setMedicalTarget] = useState<Driver | null>(null);
  const [medicalNotes, setMedicalNotes] = useState('');
  const [releasingMedical, setReleasingMedical] = useState(false);

  const loadDriverLicenses = useCallback(async () => {
    try {
      const all = await fetchAllPages(
        (p, s) =>
          listDocuments({
            owner_type: 'DRIVER',
            document_type: 'DRIVER_LICENSE',
            page: p,
            size: s,
          }),
        { pageSize: 100 },
      );
      const map: Record<string, FleetDocument> = {};
      for (const doc of all) {
        const st = (doc.status ?? '').toUpperCase();
        if (st === 'REPLACED' || st === 'CANCELLED') continue;
        if (!map[doc.owner_id]) {
          map[doc.owner_id] = doc;
        }
      }
      setLicenseByDriverId(map);
    } catch {
      // Si el servicio documental falla, no bloquea el directorio de conductores
    }
  }, []);

  const loadDrivers = useCallback(async () => {
    setLoadingDrivers(true);
    setDriversError(null);
    try {
      if (isSearching) {
        const all = await fetchAllPages(
          (p, s) =>
            listDrivers({
              status: driverStatusFilter,
              valid_until: driverValidUntil || undefined,
              page: p,
              size: s,
            }),
          { pageSize: 100 },
        );
        setDrivers(all);
        setDriversTotal(all.length);
      } else {
        const res = await listDrivers({
          status: driverStatusFilter,
          valid_until: driverValidUntil || undefined,
          page: driversPage,
          size: 15,
        });
        setDrivers(res.items);
        setDriversTotal(res.total);
      }
    } catch (err) {
      setDriversError(normalizeApiError(err));
    } finally {
      setLoadingDrivers(false);
    }
  }, [driverStatusFilter, driverValidUntil, driversPage, isSearching]);

  useEffect(() => {
    loadDrivers();
    loadDriverLicenses();
  }, [loadDrivers, loadDriverLicenses]);

  // Si llega ?driverId=<id> (por ejemplo desde Documentación legal), abre directamente su panel documental
  const targetDriverId = searchParams.get('driverId');
  useEffect(() => {
    if (!targetDriverId) return;
    let cancelled = false;

    const openFromParam = async () => {
      const existing = drivers.find((d) => d.id === targetDriverId);
      if (existing) {
        setDocsTarget(existing);
      } else {
        try {
          const fresh = await getDriverDetail(targetDriverId);
          if (!cancelled) setDocsTarget(fresh);
        } catch {
          if (!cancelled) {
            toast.warning(
              'Conductor no encontrado',
              `No se encontró el conductor ${targetDriverId} en el directorio.`,
            );
          }
        }
      }
      if (!cancelled) {
        const next = new URLSearchParams(searchParams);
        next.delete('driverId');
        setSearchParams(next, { replace: true });
      }
    };

    openFromParam();
    return () => {
      cancelled = true;
    };
  }, [targetDriverId]);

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
        const created = await createDriver({
          full_name: driverForm.full_name.trim(),
          document_number: driverForm.document_number.trim(),
          email: driverForm.email.trim(),
          phone: driverForm.phone.trim() || undefined,
        });
        setDriverModalMode(null);
        await loadDrivers();

        try {
          const creds = await provisionDriverCognito({
            driver_id: created.id,
            email: created.email,
            document_number: created.document_number,
            full_name: created.full_name,
          });
          savePasswordToLocalCache(creds.username, creds.password);
          setCreatedCredentials(creds);
          if (navigator.clipboard && window.isSecureContext) {
            await navigator.clipboard.writeText(creds.password).catch(() => {});
          }
          toast.success(
            'Conductor y cuenta Cognito creados',
            `Usuario: ${creds.username}. Contraseña copiada al portapapeles.`,
          );
        } catch (cognitoErr) {
          toast.error(
            'Conductor guardado en BD, pero falló el registro en Cognito',
            normalizeApiError(cognitoErr).message,
          );
        }
      } else if (editingDriver) {
        await updateDriver(editingDriver.id, {
          full_name: driverForm.full_name.trim(),
          email: driverForm.email.trim(),
          phone: driverForm.phone.trim() || undefined,
        });
        toast.success('Datos de conductor actualizados');
        setDriverModalMode(null);
        await loadDrivers();
      }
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

  const filteredDrivers = useMemo(() => {
    const q = debouncedSearch.trim().toLowerCase();
    if (!q) return drivers;
    return drivers.filter((d) => {
      const hay = `${d.full_name} ${d.document_number} ${d.email} ${d.phone ?? ''} ${d.id}`.toLowerCase();
      return hay.includes(q);
    });
  }, [drivers, debouncedSearch]);

  const displayedDrivers = useMemo(() => {
    if (!isSearching) return filteredDrivers;
    const start = driversPage * 15;
    return filteredDrivers.slice(start, start + 15);
  }, [filteredDrivers, isSearching, driversPage]);

  const effectiveDriversTotal = isSearching ? filteredDrivers.length : driversTotal;

  return {
    canEdit,
    drivers: displayedDrivers,
    driversPage,
    setDriversPage,
    driversTotal: effectiveDriversTotal,
    driverSearch,
    setDriverSearch: (v: string) => {
      setDriverSearch(v);
      setDriversPage(0);
    },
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
    loadDriverLicenses,
    licenseByDriverId,
    docsTarget,
    setDocsTarget,
    driverModalMode,
    setDriverModalMode,
    driverForm,
    setDriverForm,
    driverFormErrors,
    savingDriver,
    createdCredentials,
    setCreatedCredentials,
    openCreateDriver,
    openEditDriver,
    handleSaveDriver,
    medicalTarget,
    setMedicalTarget,
    medicalNotes,
    setMedicalNotes,
    releasingMedical,
    handleConfirmMedicalRelease,
  };
}
