import { useCallback, useEffect, useMemo, useState, type FormEvent } from 'react';
import { useToast } from '../../../shared/context/ToastContext';
import { useDebounce } from '../../../shared/hooks/useDebounce';
import type { Assignment, NormalizedApiError } from '../../../shared/types/domain';
import { normalizeApiError } from '../../../shared/utils/errorHandler';
import { getTodayDateInput } from '../../../shared/utils/formatters';
import {
  cancelAssignmentAdmin,
  createAdminAssignment,
  getAssignmentDetail,
  listAssignments,
} from '../services/assignmentsService';
import { validateAdminAssignment } from '../utils/assignmentsUtils';

export function useAssignments() {
  const toast = useToast();

  const [assignments, setAssignments] = useState<Assignment[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<NormalizedApiError | null>(null);

  const [activeOnly, setActiveOnly] = useState(false);
  const [statusFilter, setStatusFilter] = useState('ALL');
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');
  const [search, setSearch] = useState('');
  const debouncedSearch = useDebounce(search, 200);

  const [createOpen, setCreateOpen] = useState(false);
  const [form, setForm] = useState({
    employee_id: 'employee1',
    vehicle_type: 'CAR',
    start_date: getTodayDateInput(0),
    end_date: getTodayDateInput(2),
  });
  const [formErrors, setFormErrors] = useState<Record<string, string>>({});
  const [creating, setCreating] = useState(false);

  const [detail, setDetail] = useState<Assignment | null>(null);
  const [cancelTarget, setCancelTarget] = useState<Assignment | null>(null);
  const [cancelling, setCancelling] = useState(false);

  const loadData = useCallback(async () => {
    setLoading(true);
    setLoadError(null);
    try {
      const list = await listAssignments({
        activeOnly,
        status: statusFilter,
        start_date: startDate || undefined,
        end_date: endDate || undefined,
      });
      setAssignments(list);
    } catch (err) {
      setLoadError(normalizeApiError(err));
    } finally {
      setLoading(false);
    }
  }, [activeOnly, statusFilter, startDate, endDate]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const handleCreate = async (event: FormEvent) => {
    event.preventDefault();
    const errors = validateAdminAssignment(form);
    setFormErrors(errors);
    if (Object.keys(errors).length > 0) return;

    setCreating(true);
    try {
      const created = await createAdminAssignment({
        employee_id: form.employee_id.trim(),
        vehicle_type: form.vehicle_type,
        start_date: form.start_date,
        end_date: form.end_date,
      });
      toast.success('Asignación creada', `ID: ${created.id}`);
      setCreateOpen(false);
      await loadData();
    } catch (err) {
      const normalized = normalizeApiError(err);
      setFormErrors((prev) => ({ ...prev, ...normalized.fields }));
      toast.error('No se pudo crear la asignación', normalized.message);
    } finally {
      setCreating(false);
    }
  };

  const openDetail = async (item: Assignment) => {
    setDetail(item);
    try {
      const fresh = await getAssignmentDetail(item.id);
      setDetail(fresh);
    } catch {
      // Mantiene datos actuales
    }
  };

  const handleConfirmCancel = async () => {
    if (!cancelTarget) return;
    setCancelling(true);
    try {
      await cancelAssignmentAdmin(cancelTarget.id);
      toast.success('Asignación cancelada', `Se canceló ${cancelTarget.id}.`);
      setCancelTarget(null);
      await loadData();
    } catch (err) {
      toast.error('No se pudo cancelar la asignación', normalizeApiError(err).message);
    } finally {
      setCancelling(false);
    }
  };

  const filtered = useMemo(() => {
    const q = debouncedSearch.trim().toLowerCase();
    if (!q) return assignments;
    return assignments.filter(
      (a) =>
        a.id.toLowerCase().includes(q) ||
        a.employee_id.toLowerCase().includes(q) ||
        (a.vehicle_id ?? '').toLowerCase().includes(q) ||
        (a.driver_id ?? '').toLowerCase().includes(q),
    );
  }, [assignments, debouncedSearch]);

  const counters = useMemo(() => {
    let pending = 0;
    let inProgress = 0;
    let finished = 0;
    let interrupted = 0;
    for (const item of assignments) {
      const st = item.status.toUpperCase();
      if (st === 'PENDIENTE' || st === 'PENDING') pending += 1;
      else if (st === 'EN_CURSO' || st === 'IN_PROGRESS') inProgress += 1;
      else if (st === 'FINALIZADA' || st === 'COMPLETED') finished += 1;
      else if (st.includes('INTERRUMP')) interrupted += 1;
    }
    return { pending, inProgress, finished, interrupted };
  }, [assignments]);

  const resetFilters = () => {
    setActiveOnly(false);
    setStatusFilter('ALL');
    setStartDate('');
    setEndDate('');
    setSearch('');
  };

  return {
    assignments: filtered,
    counters,
    loading,
    loadError,
    activeOnly,
    setActiveOnly,
    statusFilter,
    setStatusFilter,
    startDate,
    setStartDate,
    endDate,
    setEndDate,
    search,
    setSearch,
    resetFilters,
    loadData,
    createOpen,
    setCreateOpen,
    form,
    setForm,
    formErrors,
    creating,
    handleCreate,
    detail,
    setDetail,
    openDetail,
    cancelTarget,
    setCancelTarget,
    cancelling,
    handleConfirmCancel,
  };
}
