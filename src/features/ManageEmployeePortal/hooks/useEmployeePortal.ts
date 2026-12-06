import { useCallback, useEffect, useMemo, useState, type FormEvent } from 'react';
import { useAuth } from '../../../shared/context/AuthContext';
import { useToast } from '../../../shared/context/ToastContext';
import type { Assignment, NormalizedApiError } from '../../../shared/types/domain';
import { normalizeApiError } from '../../../shared/utils/errorHandler';
import { getTodayDateInput } from '../../../shared/utils/formatters';
import {
  cancelPendingAssignment,
  createAssignmentRequest,
  fetchEmployeeAssignments,
} from '../services/employeePortalService';
import {
  validateEmployeeRequest,
  type EmployeeRequestFormState,
} from '../utils/employeeRequestUtils';

export function useEmployeePortal() {
  const { session } = useAuth();
  const toast = useToast();

  const [assignments, setAssignments] = useState<Assignment[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<NormalizedApiError | null>(null);
  const [statusFilter, setStatusFilter] = useState('ALL');

  const [form, setForm] = useState<EmployeeRequestFormState>({
    employee_id: session?.username || 'emp-1',
    vehicle_type: 'CAR',
    start_date: getTodayDateInput(0),
    end_date: getTodayDateInput(2),
  });
  const [formErrors, setFormErrors] = useState<Record<string, string>>({});
  const [submitting, setSubmitting] = useState(false);

  const [cancelTarget, setCancelTarget] = useState<Assignment | null>(null);
  const [cancelling, setCancelling] = useState(false);

  const loadAssignments = useCallback(async () => {
    setLoading(true);
    setLoadError(null);
    try {
      const onlyMine = session?.role === 'EMPLOYEE' ? session.username : undefined;
      const list = await fetchEmployeeAssignments(onlyMine);
      setAssignments(list);
    } catch (err) {
      setLoadError(normalizeApiError(err));
    } finally {
      setLoading(false);
    }
  }, [session?.role, session?.username]);

  useEffect(() => {
    loadAssignments();
  }, [loadAssignments]);

  const handleSubmit = async (event: FormEvent) => {
    event.preventDefault();
    const errors = validateEmployeeRequest(form);
    setFormErrors(errors);
    if (Object.keys(errors).length > 0) return;

    setSubmitting(true);
    try {
      const created = await createAssignmentRequest({
        employee_id: form.employee_id.trim(),
        vehicle_type: form.vehicle_type,
        start_date: form.start_date,
        end_date: form.end_date,
      });
      toast.success(
        'Solicitud registrada correctamente',
        created.id ? `Asignación ${created.id} en estado pendiente.` : undefined,
      );
      await loadAssignments();
    } catch (err) {
      const normalized = normalizeApiError(err);
      setFormErrors((prev) => ({ ...prev, ...normalized.fields }));
      toast.error('No se pudo crear la solicitud', normalized.message);
    } finally {
      setSubmitting(false);
    }
  };

  const confirmCancel = async () => {
    if (!cancelTarget) return;
    setCancelling(true);
    try {
      await cancelPendingAssignment(cancelTarget.id);
      toast.success('Solicitud cancelada', `La asignación ${cancelTarget.id} fue cancelada.`);
      setCancelTarget(null);
      await loadAssignments();
    } catch (err) {
      const normalized = normalizeApiError(err);
      toast.error('No se pudo cancelar la asignación', normalized.message);
    } finally {
      setCancelling(false);
    }
  };

  const filtered = useMemo(() => {
    if (statusFilter === 'ALL') return assignments;
    return assignments.filter((item) => item.status.toUpperCase() === statusFilter);
  }, [assignments, statusFilter]);

  const metrics = useMemo(() => {
    let active = 0;
    let pending = 0;
    let completed = 0;
    for (const item of assignments) {
      const st = item.status.toUpperCase();
      if (st === 'EN_CURSO' || st === 'IN_PROGRESS') active += 1;
      else if (st === 'PENDIENTE' || st === 'PENDING') pending += 1;
      else if (st === 'FINALIZADA' || st === 'COMPLETED') completed += 1;
    }
    return { active, pending, completed };
  }, [assignments]);

  return {
    assignments: filtered,
    metrics,
    loading,
    loadError,
    statusFilter,
    setStatusFilter,
    form,
    setForm,
    formErrors,
    submitting,
    cancelTarget,
    setCancelTarget,
    cancelling,
    loadAssignments,
    handleSubmit,
    confirmCancel,
  };
}
