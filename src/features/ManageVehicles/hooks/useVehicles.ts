import { useCallback, useEffect, useMemo, useState, type FormEvent } from 'react';
import { useSearchParams } from 'react-router-dom';
import { useAuth } from '../../../shared/context/AuthContext';
import { useToast } from '../../../shared/context/ToastContext';
import { useDebounce } from '../../../shared/hooks/useDebounce';
import type {
  NormalizedApiError,
  Vehicle,
  VehicleHistoryItem,
} from '../../../shared/types/domain';
import { normalizeApiError } from '../../../shared/utils/errorHandler';
import { fetchAllPages } from '../../../shared/utils/pagination';
import {
  createVehicle,
  deleteVehicle,
  getVehicleDetail,
  getVehicleHistory,
  listVehicles,
  updateVehicle,
} from '../services/vehiclesService';
import {
  formatPlateForSubmit,
  validateCreateVehicle,
  validateEditVehicle,
  type VehicleCreateForm,
  type VehicleEditForm,
} from '../utils/vehicleValidation';

const INITIAL_CREATE_FORM: VehicleCreateForm = {
  plate: '',
  vehicle_type: 'CAR',
  brand: '',
  model: '',
  year: String(new Date().getFullYear()),
  color: '',
  notes: '',
  odometer_km: '0',
};

export function useVehicles() {
  const { session } = useAuth();
  const toast = useToast();
  const [searchParams, setSearchParams] = useSearchParams();
  const canEdit = session?.role === 'FLEET_ADMIN';

  const [vehicles, setVehicles] = useState<Vehicle[]>([]);
  const [catalogVehicles, setCatalogVehicles] = useState<Vehicle[]>([]);
  const [activeTab, setActiveTab] = useState<'inventory' | 'documents'>('inventory');
  const [auditVehicleId, setAuditVehicleId] = useState('');
  const [pinnedAuditVehicle, setPinnedAuditVehicle] = useState<Vehicle | null>(null);
  const [summaryCounts, setSummaryCounts] = useState<Record<string, number>>({});
  const [page, setPage] = useState(0);
  const [size] = useState(15);
  const [total, setTotal] = useState(0);

  const [statusFilter, setStatusFilter] = useState('ALL');
  const [typeFilter, setTypeFilter] = useState('ALL');
  const [validUntil, setValidUntil] = useState('');
  const [searchText, setSearchText] = useState('');
  const debouncedSearch = useDebounce(searchText, 200);

  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<NormalizedApiError | null>(null);

  const [createOpen, setCreateOpen] = useState(false);
  const [createForm, setCreateForm] = useState<VehicleCreateForm>(INITIAL_CREATE_FORM);
  const [createErrors, setCreateErrors] = useState<Record<string, string>>({});
  const [creating, setCreating] = useState(false);

  const [editTarget, setEditTarget] = useState<Vehicle | null>(null);
  const [editForm, setEditForm] = useState<VehicleEditForm>({
    brand: '',
    model: '',
    year: '',
    color: '',
    notes: '',
  });
  const [editErrors, setEditErrors] = useState<Record<string, string>>({});
  const [savingEdit, setSavingEdit] = useState(false);

  const [detailVehicle, setDetailVehicle] = useState<Vehicle | null>(null);
  const [detailHistory, setDetailHistory] = useState<VehicleHistoryItem[]>([]);
  const [loadingDetail, setLoadingDetail] = useState(false);

  const [deleteTarget, setDeleteTarget] = useState<Vehicle | null>(null);
  const [deleting, setDeleting] = useState(false);

  const loadCatalog = useCallback(async () => {
    try {
      const all = await fetchAllPages((p, s) => listVehicles({ page: p, size: s }), {
        pageSize: 100,
      });
      setCatalogVehicles(all);
      if (all.length > 0) {
        setAuditVehicleId((prev) => prev || all[0].vehicle_id);
      }
    } catch {
      // Mantiene los vehículos de la página actual como respaldo
    }
  }, []);

  const loadVehicles = useCallback(async () => {
    // Si está buscando sin filtro de vigencia y ya tenemos el catálogo completo, filtramos al instante sin recargar
    if (debouncedSearch.trim() && !validUntil && catalogVehicles.length > 0) {
      setLoading(false);
      return;
    }

    setLoading(true);
    setLoadError(null);
    try {
      if (debouncedSearch.trim()) {
        const all = await fetchAllPages(
          (p, s) =>
            listVehicles({
              status: statusFilter,
              type: typeFilter,
              valid_until: validUntil || undefined,
              page: p,
              size: s,
            }),
          { pageSize: 100 },
        );
        setVehicles(all);
        setTotal(all.length);
      } else {
        const res = await listVehicles({
          status: statusFilter,
          type: typeFilter,
          valid_until: validUntil || undefined,
          page,
          size,
        });
        setVehicles(res.items);
        setTotal(res.total);
        if (Object.keys(res.summaryCounts).length > 0) {
          setSummaryCounts(res.summaryCounts);
        }
      }
    } catch (err) {
      setLoadError(normalizeApiError(err));
    } finally {
      setLoading(false);
    }
  }, [statusFilter, typeFilter, validUntil, page, size, debouncedSearch, catalogVehicles.length]);

  useEffect(() => {
    loadVehicles();
  }, [loadVehicles]);

  useEffect(() => {
    loadCatalog();
  }, [loadCatalog]);

  const openVehicleDocuments = (vehicle: Vehicle) => {
    setPinnedAuditVehicle(vehicle);
    setAuditVehicleId(vehicle.vehicle_id);
    setActiveTab('documents');
  };

  // Si llega ?vehicleId=<id> (por ejemplo desde Documentación legal), abre directamente su detalle
  const targetVehicleId = searchParams.get('vehicleId');
  useEffect(() => {
    if (!targetVehicleId) return;
    let cancelled = false;

    const openFromParam = async () => {
      const existing =
        catalogVehicles.find((v) => v.vehicle_id === targetVehicleId) ||
        vehicles.find((v) => v.vehicle_id === targetVehicleId);

      setDetailHistory([]);
      setLoadingDetail(true);
      if (existing) setDetailVehicle(existing);

      try {
        const [full, history] = await Promise.allSettled([
          getVehicleDetail(targetVehicleId),
          getVehicleHistory(targetVehicleId),
        ]);
        if (cancelled) return;
        if (full.status === 'fulfilled') {
          setDetailVehicle(full.value);
        } else if (!existing) {
          toast.warning(
            'Vehículo no encontrado',
            `No se encontró el vehículo ${targetVehicleId} en el inventario.`,
          );
        }
        if (history.status === 'fulfilled') setDetailHistory(history.value);
      } finally {
        if (!cancelled) setLoadingDetail(false);
      }

      const next = new URLSearchParams(searchParams);
      next.delete('vehicleId');
      setSearchParams(next, { replace: true });
    };

    openFromParam();
    return () => {
      cancelled = true;
    };
  }, [targetVehicleId]);

  const openDetail = async (vehicle: Vehicle) => {
    setDetailVehicle(vehicle);
    setDetailHistory([]);
    setLoadingDetail(true);
    try {
      const [full, history] = await Promise.allSettled([
        getVehicleDetail(vehicle.vehicle_id),
        getVehicleHistory(vehicle.vehicle_id),
      ]);
      if (full.status === 'fulfilled') setDetailVehicle(full.value);
      if (history.status === 'fulfilled') setDetailHistory(history.value);
    } finally {
      setLoadingDetail(false);
    }
  };

  const openEdit = (vehicle: Vehicle) => {
    setEditTarget(vehicle);
    setEditForm({
      brand: vehicle.brand ?? '',
      model: vehicle.model ?? '',
      year: String(vehicle.year ?? ''),
      color: vehicle.color ?? '',
      notes: vehicle.notes ?? '',
    });
    setEditErrors({});
  };

  const handleCreate = async (event: FormEvent) => {
    event.preventDefault();
    const errors = validateCreateVehicle(createForm);
    setCreateErrors(errors);
    if (Object.keys(errors).length > 0) return;

    setCreating(true);
    try {
      const created = await createVehicle({
        plate: formatPlateForSubmit(createForm.plate),
        vehicle_type: createForm.vehicle_type,
        brand: createForm.brand.trim(),
        model: createForm.model.trim(),
        year: Number(createForm.year),
        color: createForm.color.trim() || undefined,
        notes: createForm.notes.trim() || undefined,
        odometer_km: Number(createForm.odometer_km),
      });
      toast.success('Vehículo registrado', `Placa ${created.plate} añadida en estado Activo.`);
      setCreateForm(INITIAL_CREATE_FORM);
      setCreateOpen(false);
      await Promise.all([loadVehicles(), loadCatalog()]);
    } catch (err) {
      const normalized = normalizeApiError(err);
      setCreateErrors((prev) => ({ ...prev, ...normalized.fields }));
      toast.error('No se pudo registrar el vehículo', normalized.message);
    } finally {
      setCreating(false);
    }
  };

  const handleSaveEdit = async (event: FormEvent) => {
    event.preventDefault();
    if (!editTarget) return;
    const errors = validateEditVehicle(editForm);
    setEditErrors(errors);
    if (Object.keys(errors).length > 0) return;

    setSavingEdit(true);
    try {
      const updated = await updateVehicle(editTarget.vehicle_id, {
        brand: editForm.brand.trim(),
        model: editForm.model.trim(),
        year: Number(editForm.year),
        color: editForm.color.trim() || undefined,
        notes: editForm.notes.trim() || undefined,
      });
      toast.success('Vehículo actualizado', `Se guardaron los cambios para ${updated.plate}.`);
      setEditTarget(null);
      await Promise.all([loadVehicles(), loadCatalog()]);
    } catch (err) {
      const normalized = normalizeApiError(err);
      setEditErrors((prev) => ({ ...prev, ...normalized.fields }));
      toast.error('No se pudo actualizar el vehículo', normalized.message);
    } finally {
      setSavingEdit(false);
    }
  };

  const handleConfirmDelete = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      await deleteVehicle(deleteTarget.vehicle_id);
      toast.success(
        'Vehículo dado de baja',
        `Placa ${deleteTarget.plate} marcada con borrado lógico.`,
      );
      setDeleteTarget(null);
      await Promise.all([loadVehicles(), loadCatalog()]);
    } catch (err) {
      toast.error('No se pudo eliminar el vehículo', normalizeApiError(err).message);
    } finally {
      setDeleting(false);
    }
  };

  const isSearching = debouncedSearch.trim().length > 0;

  const filteredMatches = useMemo(() => {
    const q = debouncedSearch.trim().toLowerCase();
    if (!q) return vehicles;
    const source = !validUntil && catalogVehicles.length > 0 ? catalogVehicles : vehicles;
    return source.filter((v) => {
      if (statusFilter !== 'ALL' && v.status.toUpperCase() !== statusFilter.toUpperCase()) {
        return false;
      }
      if (typeFilter !== 'ALL' && v.vehicle_type.toUpperCase() !== typeFilter.toUpperCase()) {
        return false;
      }
      return (
        v.plate.toLowerCase().includes(q) ||
        v.brand.toLowerCase().includes(q) ||
        v.model.toLowerCase().includes(q) ||
        v.vehicle_id.toLowerCase().includes(q)
      );
    });
  }, [vehicles, catalogVehicles, debouncedSearch, validUntil, statusFilter, typeFilter]);

  const displayedVehicles = useMemo(() => {
    if (!isSearching) return filteredMatches;
    const start = page * size;
    return filteredMatches.slice(start, start + size);
  }, [filteredMatches, isSearching, page, size]);

  const effectiveTotal = isSearching ? filteredMatches.length : total;

  // Fusiona el catálogo completo con el vehículo seleccionado puntualmente para que nunca se pierda al venir de página 2+
  const mergedCatalogVehicles = useMemo(() => {
    const base = catalogVehicles.length > 0 ? catalogVehicles : vehicles;
    if (
      pinnedAuditVehicle &&
      !base.some((v) => v.vehicle_id === pinnedAuditVehicle.vehicle_id)
    ) {
      return [pinnedAuditVehicle, ...base];
    }
    return base;
  }, [catalogVehicles, vehicles, pinnedAuditVehicle]);

  const selectedAuditVehicle = useMemo(() => {
    if (auditVehicleId) {
      const fromCatalog = mergedCatalogVehicles.find((v) => v.vehicle_id === auditVehicleId);
      if (fromCatalog) return fromCatalog;
      const fromPage = vehicles.find((v) => v.vehicle_id === auditVehicleId);
      if (fromPage) return fromPage;
      if (pinnedAuditVehicle?.vehicle_id === auditVehicleId) return pinnedAuditVehicle;
    }
    return mergedCatalogVehicles[0] ?? null;
  }, [auditVehicleId, mergedCatalogVehicles, vehicles, pinnedAuditVehicle]);

  const totals = useMemo(() => {
    const active = summaryCounts.ACTIVE ?? 0;
    const onRoute = summaryCounts.ON_ROUTE ?? 0;
    const maintenance = summaryCounts.IN_MAINTENANCE ?? 0;
    const blocked = (summaryCounts.BLOCKED ?? 0) + (summaryCounts.INACTIVE_EXPIRED_DOCUMENTS ?? 0);
    const fleetTotal = active + onRoute + maintenance + blocked || total;
    return { fleetTotal, active, onRoute, maintenance, blocked };
  }, [summaryCounts, total]);

  const resetFilters = () => {
    setStatusFilter('ALL');
    setTypeFilter('ALL');
    setValidUntil('');
    setSearchText('');
    setPage(0);
  };

  return {
    canEdit,
    activeTab,
    setActiveTab,
    auditVehicleId,
    setAuditVehicleId: (id: string) => {
      setAuditVehicleId(id);
      const found = mergedCatalogVehicles.find((v) => v.vehicle_id === id) ?? null;
      if (found) setPinnedAuditVehicle(found);
    },
    catalogVehicles: mergedCatalogVehicles,
    selectedAuditVehicle,
    openVehicleDocuments,
    vehicles: displayedVehicles,
    totals,
    page,
    setPage,
    size,
    total: effectiveTotal,
    statusFilter,
    setStatusFilter: (v: string) => {
      setStatusFilter(v);
      setPage(0);
    },
    typeFilter,
    setTypeFilter: (v: string) => {
      setTypeFilter(v);
      setPage(0);
    },
    validUntil,
    setValidUntil: (v: string) => {
      setValidUntil(v);
      setPage(0);
    },
    searchText,
    setSearchText: (v: string) => {
      setSearchText(v);
      setPage(0);
    },
    loading,
    loadError,
    loadVehicles: () => Promise.all([loadVehicles(), loadCatalog()]),
    resetFilters,
    createOpen,
    setCreateOpen,
    createForm,
    setCreateForm,
    createErrors,
    creating,
    handleCreate,
    editTarget,
    setEditTarget,
    editForm,
    setEditForm,
    editErrors,
    savingEdit,
    openEdit,
    handleSaveEdit,
    detailVehicle,
    setDetailVehicle,
    detailHistory,
    loadingDetail,
    openDetail,
    deleteTarget,
    setDeleteTarget,
    deleting,
    handleConfirmDelete,
  };
}
