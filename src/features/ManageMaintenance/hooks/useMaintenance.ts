import { useCallback, useEffect, useMemo, useState, type FormEvent } from 'react';
import { useAuth } from '../../../shared/context/AuthContext';
import { useToast } from '../../../shared/context/ToastContext';
import type {
  MaintenanceOrder,
  MaintenanceRule,
  NormalizedApiError,
  Technician,
  Vehicle,
} from '../../../shared/types/domain';
import { normalizeApiError } from '../../../shared/utils/errorHandler';
import { fetchAllPages } from '../../../shared/utils/pagination';
import { getVehicleDetail, listVehicles } from '../../ManageVehicles/services/vehiclesService';
import {
  provisionCognitoUser,
  type ProvisionedUserResponse,
} from '../../ManageUsers/services/usersService';
import { savePasswordToLocalCache } from '../../ManageUsers/utils/usersUtils';
import {
  addMaintenanceLog,
  assignOrderTechnician,
  createMaintenanceRule,
  createManualMaintenanceOrder,
  createTechnician,
  getMaintenanceOrderDetail,
  listMaintenanceOrders,
  listMaintenanceRules,
  listTechnicians,
  runPreventiveInspection,
  updateMaintenanceRule,
  updateMaintenanceStatus,
} from '../services/maintenanceService';
import {
  isValidHttpUrl,
  LOG_MIN_NOTES,
  validateNewOrder,
  validateNewRule,
  validateRuleThresholds,
  validateTechnician,
} from '../utils/maintenanceUtils';

export type MaintenanceTab = 'orders' | 'rules' | 'technicians';

const ORDERS_PAGE_SIZE = 15;
const VEHICLES_LOOKUP_SIZE = 100;

const EMPTY_ORDER_FORM = {
  vehicle_id: '',
  maintenance_type: 'PREVENTIVO',
  description: '',
  assigned_workshop: '',
  technician_id: '',
};

const EMPTY_RULE_FORM = {
  scope_type: 'CATEGORIA',
  vehicle_category: 'CAMIONETA',
  vehicle_id: '',
  mileage_interval_km: '10000',
  time_interval_days: '180',
  routine_description: '',
};

export function useMaintenance() {
  const { session } = useAuth();
  const toast = useToast();
  const isAdmin = session?.role === 'FLEET_ADMIN';
  const isTechnician = session?.role === 'MAINTENANCE_TECHNICIAN';

  const [activeTab, setActiveTab] = useState<MaintenanceTab>('orders');
  const [orders, setOrders] = useState<MaintenanceOrder[]>([]);
  const [ordersTotal, setOrdersTotal] = useState(0);
  const [ordersPage, setOrdersPage] = useState(0);
  const [ordersSummary, setOrdersSummary] = useState<Record<string, unknown> | undefined>();
  const [statusFilter, setStatusFilter] = useState('ALL');
  const [typeFilter, setTypeFilter] = useState('ALL');
  const [technicianFilter, setTechnicianFilter] = useState('ALL');
  const [loadingOrders, setLoadingOrders] = useState(true);
  const [ordersError, setOrdersError] = useState<NormalizedApiError | null>(null);

  const [selectedOrder, setSelectedOrder] = useState<MaintenanceOrder | null>(null);
  const [loadingDetail, setLoadingDetail] = useState(false);

  const [logType, setLogType] = useState('AVANCE');
  const [logNotes, setLogNotes] = useState('');
  const [logCost, setLogCost] = useState('');
  const [logAttachmentUrl, setLogAttachmentUrl] = useState('');
  const [logAttachmentName, setLogAttachmentName] = useState('');
  const [savingLog, setSavingLog] = useState(false);

  const [confirmCompleteOpen, setConfirmCompleteOpen] = useState(false);
  const [updatingStatus, setUpdatingStatus] = useState(false);

  // Admin: preventive inspection (HU-02)
  const [confirmInspectionOpen, setConfirmInspectionOpen] = useState(false);
  const [runningInspection, setRunningInspection] = useState(false);

  // Admin: manual order
  const [orderModalOpen, setOrderModalOpen] = useState(false);
  const [orderForm, setOrderForm] = useState(EMPTY_ORDER_FORM);
  const [orderFormErrors, setOrderFormErrors] = useState<Record<string, string>>({});
  const [creatingOrder, setCreatingOrder] = useState(false);

  // Preventive rules
  const [rules, setRules] = useState<MaintenanceRule[]>([]);
  const [loadingRules, setLoadingRules] = useState(false);
  const [rulesError, setRulesError] = useState<NormalizedApiError | null>(null);
  const [ruleModalOpen, setRuleModalOpen] = useState(false);
  const [ruleForm, setRuleForm] = useState(EMPTY_RULE_FORM);
  const [ruleErrors, setRuleErrors] = useState<Record<string, string>>({});
  const [savingRule, setSavingRule] = useState(false);
  const [editingRule, setEditingRule] = useState<MaintenanceRule | null>(null);
  const [editRuleForm, setEditRuleForm] = useState({
    mileage_interval_km: '',
    time_interval_days: '',
    routine_description: '',
  });
  const [editRuleErrors, setEditRuleErrors] = useState<Record<string, string>>({});

  // Technicians
  const [technicians, setTechnicians] = useState<Technician[]>([]);
  const [loadingTechs, setLoadingTechs] = useState(false);
  const [techsError, setTechsError] = useState<NormalizedApiError | null>(null);
  const [techModalOpen, setTechModalOpen] = useState(false);
  const [techForm, setTechForm] = useState({
    name: '',
    email: '',
    phone_number: '',
    username: '',
  });
  const [techErrors, setTechErrors] = useState<Record<string, string>>({});
  const [savingTech, setSavingTech] = useState(false);
  const [createdTechCredentials, setCreatedTechCredentials] =
    useState<ProvisionedUserResponse | null>(null);
  const [assignTechId, setAssignTechId] = useState('');
  const [assigningTech, setAssigningTech] = useState(false);

  // Vehicles (G7) to pick and label vehicles instead of typing UUIDs
  const [vehicles, setVehicles] = useState<Vehicle[]>([]);
  const [vehiclesUnavailable, setVehiclesUnavailable] = useState(false);
  // Manual order: active vehicles fetched fresh every time the form opens, so a vehicle
  // locked since the page loaded is never offered
  const [activeVehicles, setActiveVehicles] = useState<Vehicle[]>([]);
  const [loadingActiveVehicles, setLoadingActiveVehicles] = useState(false);
  // Technician: detail of the vehicles in the assigned orders (GET /vehicles/{id})
  const [vehicleDetails, setVehicleDetails] = useState<Record<string, Vehicle>>({});

  const loadOrders = useCallback(async () => {
    setLoadingOrders(true);
    setOrdersError(null);
    try {
      const res = await listMaintenanceOrders({
        onlyMine: isTechnician,
        status: statusFilter,
        maintenance_type: typeFilter,
        technician_id: technicianFilter,
        page: ordersPage,
        size: ORDERS_PAGE_SIZE,
      });
      setOrders(res.items);
      setOrdersTotal(res.total);
      setOrdersSummary(res.summary);
    } catch (err) {
      setOrdersError(normalizeApiError(err));
    } finally {
      setLoadingOrders(false);
    }
  }, [isTechnician, statusFilter, typeFilter, technicianFilter, ordersPage]);

  const loadRules = useCallback(async () => {
    setLoadingRules(true);
    setRulesError(null);
    try {
      setRules(await listMaintenanceRules());
    } catch (err) {
      setRulesError(normalizeApiError(err));
    } finally {
      setLoadingRules(false);
    }
  }, []);

  const loadTechnicians = useCallback(async () => {
    setLoadingTechs(true);
    setTechsError(null);
    try {
      setTechnicians(await listTechnicians());
    } catch (err) {
      setTechsError(normalizeApiError(err));
    } finally {
      setLoadingTechs(false);
    }
  }, []);

  const loadVehicles = useCallback(async () => {
    try {
      const all = await fetchAllPages((p, s) => listVehicles({ page: p, size: s }), {
        pageSize: VEHICLES_LOOKUP_SIZE,
      });
      setVehicles(all);
      setVehiclesUnavailable(false);
    } catch {
      setVehiclesUnavailable(true);
    }
  }, []);

  const loadActiveVehicles = useCallback(async () => {
    setLoadingActiveVehicles(true);
    try {
      const res = await listVehicles({ status: 'ACTIVE', page: 0, size: VEHICLES_LOOKUP_SIZE });
      // Filtered again on the client in case the API ignores the status parameter
      setActiveVehicles(res.items.filter((v) => v.status === 'ACTIVE'));
      setVehiclesUnavailable(false);
    } catch {
      setActiveVehicles([]);
      setVehiclesUnavailable(true);
    } finally {
      setLoadingActiveVehicles(false);
    }
  }, []);

  useEffect(() => {
    loadOrders();
  }, [loadOrders]);

  useEffect(() => {
    if (!isAdmin) return;
    loadTechnicians();
    loadVehicles();
  }, [isAdmin, loadTechnicians, loadVehicles]);

  useEffect(() => {
    if (!isTechnician) return;
    const missing = [...new Set(orders.map((o) => o.vehicle_id))].filter(
      (id) => id && !vehicleDetails[id],
    );
    if (missing.length === 0) return;
    let cancelled = false;
    Promise.allSettled(missing.map((id) => getVehicleDetail(id))).then((results) => {
      if (cancelled) return;
      const found: Record<string, Vehicle> = {};
      results.forEach((result) => {
        if (result.status === 'fulfilled') found[result.value.vehicle_id] = result.value;
      });
      if (Object.keys(found).length > 0) setVehicleDetails((prev) => ({ ...prev, ...found }));
    });
    return () => {
      cancelled = true;
    };
  }, [isTechnician, orders, vehicleDetails]);

  useEffect(() => {
    if (isAdmin && activeTab === 'rules') loadRules();
  }, [isAdmin, activeTab, loadRules]);

  const technicianById = useMemo(
    () => new Map(technicians.map((t) => [t.id, t])),
    [technicians],
  );
  const vehicleById = useMemo(
    () =>
      new Map([
        ...Object.values(vehicleDetails).map((v) => [v.vehicle_id, v] as const),
        ...vehicles.map((v) => [v.vehicle_id, v] as const),
      ]),
    [vehicles, vehicleDetails],
  );
  const activeVehicleOptions = useMemo(
    () =>
      activeVehicles.map((v) => ({ value: v.vehicle_id, label: `${v.plate} · ${v.brand} ${v.model}` })),
    [activeVehicles],
  );
  const allVehicleOptions = useMemo(
    () => vehicles.map((v) => ({ value: v.vehicle_id, label: `${v.plate} · ${v.brand} ${v.model}` })),
    [vehicles],
  );
  const technicianOptions = useMemo(
    () =>
      technicians
        .filter((t) => t.is_active)
        .map((t) => ({ value: t.id, label: `${t.name} · ${t.email}` })),
    [technicians],
  );

  const refreshDetail = useCallback(async (orderId: string) => {
    setLoadingDetail(true);
    try {
      setSelectedOrder(await getMaintenanceOrderDetail(orderId));
    } catch {
      // keeps the summary already shown
    } finally {
      setLoadingDetail(false);
    }
  }, []);

  const selectOrder = async (order: MaintenanceOrder) => {
    setSelectedOrder(order);
    setAssignTechId(order.technician_id ?? '');
    await refreshDetail(order.id);
  };

  const handleRunInspection = async () => {
    setRunningInspection(true);
    try {
      await runPreventiveInspection();
      setConfirmInspectionOpen(false);
      toast.success(
        'Inspección preventiva ejecutada',
        'Se evaluó la flota activa; las nuevas órdenes aparecen como Programadas.',
      );
      setOrdersPage(0);
      await loadOrders();
    } catch (err) {
      const error = normalizeApiError(err);
      toast.error(
        error.code === 'INSPECTION_IN_PROGRESS'
          ? 'Ya hay una inspección en curso'
          : 'No se pudo ejecutar la inspección',
        error.message,
      );
    } finally {
      setRunningInspection(false);
    }
  };

  const handleAdvanceStatus = async (nextStatus: 'EN_PROCESO' | 'COMPLETADO') => {
    if (!selectedOrder) return;
    setUpdatingStatus(true);
    try {
      await updateMaintenanceStatus(selectedOrder.id, nextStatus);
      setConfirmCompleteOpen(false);
      toast.success(
        nextStatus === 'COMPLETADO' ? 'Orden finalizada y vehículo liberado' : 'Orden iniciada',
      );
      await Promise.all([refreshDetail(selectedOrder.id), loadOrders()]);
    } catch (err) {
      toast.error('No se pudo cambiar el estado', normalizeApiError(err).message);
    } finally {
      setUpdatingStatus(false);
    }
  };

  const handleAddLog = async (event: FormEvent) => {
    event.preventDefault();
    if (!selectedOrder) return;
    if (logNotes.trim().length < LOG_MIN_NOTES) {
      toast.error('Nota demasiado corta', `Escribe al menos ${LOG_MIN_NOTES} caracteres.`);
      return;
    }
    const attachmentUrl = logAttachmentUrl.trim();
    if (attachmentUrl && !isValidHttpUrl(attachmentUrl)) {
      toast.error('Enlace inválido', 'El adjunto debe ser una URL http:// o https://.');
      return;
    }
    setSavingLog(true);
    try {
      await addMaintenanceLog(selectedOrder.id, {
        log_type: logType,
        notes: logNotes.trim(),
        cost_delta: logCost !== '' ? Number(logCost) : undefined,
        attachments: attachmentUrl
          ? [
              {
                file_url: attachmentUrl,
                file_name: logAttachmentName.trim() || attachmentUrl.split('/').pop() || 'adjunto',
              },
            ]
          : undefined,
      });
      setLogNotes('');
      setLogCost('');
      setLogAttachmentUrl('');
      setLogAttachmentName('');
      toast.success('Registro añadido a la bitácora');
      await refreshDetail(selectedOrder.id);
    } catch (err) {
      toast.error('No se pudo guardar en bitácora', normalizeApiError(err).message);
    } finally {
      setSavingLog(false);
    }
  };

  const handleAssignTechnician = async () => {
    if (!selectedOrder || !assignTechId) return;
    setAssigningTech(true);
    try {
      await assignOrderTechnician(selectedOrder.id, assignTechId);
      toast.success('Técnico asignado a la orden');
      await Promise.all([refreshDetail(selectedOrder.id), loadOrders()]);
    } catch (err) {
      toast.error('No se pudo asignar el técnico', normalizeApiError(err).message);
    } finally {
      setAssigningTech(false);
    }
  };

  const openOrderModal = () => {
    setOrderForm(EMPTY_ORDER_FORM);
    setOrderFormErrors({});
    setOrderModalOpen(true);
    void loadActiveVehicles();
  };

  const handleCreateOrder = async (event: FormEvent) => {
    event.preventDefault();
    const errors = validateNewOrder(orderForm);
    setOrderFormErrors(errors);
    if (Object.keys(errors).length > 0) return;

    setCreatingOrder(true);
    try {
      await createManualMaintenanceOrder({
        vehicle_id: orderForm.vehicle_id.trim(),
        maintenance_type: orderForm.maintenance_type,
        description: orderForm.description.trim(),
        assigned_workshop: orderForm.assigned_workshop.trim(),
        technician_id: orderForm.technician_id || undefined,
      });
      toast.success('Orden manual creada', 'El vehículo quedó bloqueado en mantenimiento.');
      setOrderModalOpen(false);
      await Promise.all([loadOrders(), loadVehicles()]);
    } catch (err) {
      toast.error('No se pudo crear la orden', normalizeApiError(err).message);
    } finally {
      setCreatingOrder(false);
    }
  };

  const openRuleModal = () => {
    setRuleForm(EMPTY_RULE_FORM);
    setRuleErrors({});
    setRuleModalOpen(true);
  };

  const handleCreateRule = async (event: FormEvent) => {
    event.preventDefault();
    const errors = validateNewRule(ruleForm);
    setRuleErrors(errors);
    if (Object.keys(errors).length > 0) return;

    setSavingRule(true);
    try {
      await createMaintenanceRule({
        scope_type: ruleForm.scope_type,
        vehicle_category: ruleForm.scope_type === 'CATEGORIA' ? ruleForm.vehicle_category : undefined,
        vehicle_id: ruleForm.scope_type === 'VEHICULO' ? ruleForm.vehicle_id.trim() : undefined,
        mileage_interval_km: Number(ruleForm.mileage_interval_km),
        time_interval_days: Number(ruleForm.time_interval_days),
        routine_description: ruleForm.routine_description.trim() || undefined,
      });
      toast.success('Regla preventiva registrada');
      setRuleModalOpen(false);
      await loadRules();
    } catch (err) {
      toast.error('No se pudo crear la regla', normalizeApiError(err).message);
    } finally {
      setSavingRule(false);
    }
  };

  const openEditRule = (rule: MaintenanceRule) => {
    setEditingRule(rule);
    setEditRuleErrors({});
    setEditRuleForm({
      mileage_interval_km: String(rule.mileage_interval_km ?? ''),
      time_interval_days: String(rule.time_interval_days ?? ''),
      routine_description: rule.routine_description ?? '',
    });
  };

  const handleUpdateRule = async (event: FormEvent) => {
    event.preventDefault();
    if (!editingRule) return;
    const errors = validateRuleThresholds(editRuleForm);
    setEditRuleErrors(errors);
    if (Object.keys(errors).length > 0) return;

    setSavingRule(true);
    try {
      await updateMaintenanceRule(editingRule.id, {
        mileage_interval_km: Number(editRuleForm.mileage_interval_km),
        time_interval_days: Number(editRuleForm.time_interval_days),
        routine_description: editRuleForm.routine_description.trim() || undefined,
      });
      toast.success('Regla actualizada');
      setEditingRule(null);
      await loadRules();
    } catch (err) {
      toast.error('No se pudo actualizar la regla', normalizeApiError(err).message);
    } finally {
      setSavingRule(false);
    }
  };

  const handleToggleRule = async (rule: MaintenanceRule) => {
    try {
      // The API requires both thresholds on every update, so the current ones are resent.
      await updateMaintenanceRule(rule.id, {
        mileage_interval_km: rule.mileage_interval_km ?? 0,
        time_interval_days: rule.time_interval_days ?? 0,
        is_active: !rule.is_active,
      });
      toast.success(rule.is_active ? 'Regla desactivada' : 'Regla reactivada');
      await loadRules();
    } catch (err) {
      toast.error('No se pudo actualizar la regla', normalizeApiError(err).message);
    }
  };

  const handleCreateTechnician = async (event: FormEvent) => {
    event.preventDefault();
    const errors = validateTechnician(techForm);
    setTechErrors(errors);
    if (Object.keys(errors).length > 0) return;

    setSavingTech(true);
    try {
      const created = await createTechnician({
        name: techForm.name.trim(),
        email: techForm.email.trim(),
        phone_number: techForm.phone_number.trim() || undefined,
      });
      setTechModalOpen(false);
      setTechForm({ name: '', email: '', phone_number: '', username: '' });
      await loadTechnicians();

      try {
        const creds = await provisionCognitoUser({
          role: 'MAINTENANCE_TECHNICIAN',
          username: techForm.username.trim() || undefined,
          full_name: created.name,
          email: created.email,
          entity_id: created.id,
        });
        savePasswordToLocalCache(creds.username, creds.password);
        setCreatedTechCredentials(creds);
        if (navigator.clipboard && window.isSecureContext) {
          await navigator.clipboard.writeText(creds.password).catch(() => {});
        }
        toast.success(
          'Técnico y cuenta creados',
          `Usuario: ${creds.username}. Contraseña copiada al portapapeles.`,
        );
      } catch (cognitoErr) {
        toast.error(
          'Técnico guardado en BD, pero falló el registro en Cognito',
          normalizeApiError(cognitoErr).message,
        );
      }
    } catch (err) {
      toast.error('No se pudo registrar el técnico', normalizeApiError(err).message);
    } finally {
      setSavingTech(false);
    }
  };

  const resetPageWith = (setter: (v: string) => void) => (v: string) => {
    setter(v);
    setOrdersPage(0);
  };

  return {
    isAdmin,
    isTechnician,
    activeTab,
    setActiveTab,
    orders,
    ordersTotal,
    ordersPage,
    setOrdersPage,
    ordersSummary,
    statusFilter,
    setStatusFilter: resetPageWith(setStatusFilter),
    typeFilter,
    setTypeFilter: resetPageWith(setTypeFilter),
    technicianFilter,
    setTechnicianFilter: resetPageWith(setTechnicianFilter),
    loadingOrders,
    ordersError,
    loadOrders,
    selectedOrder,
    loadingDetail,
    selectOrder,
    logType,
    setLogType,
    logNotes,
    setLogNotes,
    logCost,
    setLogCost,
    logAttachmentUrl,
    setLogAttachmentUrl,
    logAttachmentName,
    setLogAttachmentName,
    savingLog,
    handleAddLog,
    confirmCompleteOpen,
    setConfirmCompleteOpen,
    updatingStatus,
    handleAdvanceStatus,
    confirmInspectionOpen,
    setConfirmInspectionOpen,
    runningInspection,
    handleRunInspection,
    assignTechId,
    setAssignTechId,
    assigningTech,
    handleAssignTechnician,
    orderModalOpen,
    setOrderModalOpen,
    openOrderModal,
    orderForm,
    setOrderForm,
    orderFormErrors,
    creatingOrder,
    handleCreateOrder,
    rules,
    loadingRules,
    rulesError,
    loadRules,
    ruleModalOpen,
    setRuleModalOpen,
    openRuleModal,
    ruleForm,
    setRuleForm,
    ruleErrors,
    savingRule,
    handleCreateRule,
    handleToggleRule,
    editingRule,
    setEditingRule,
    openEditRule,
    editRuleForm,
    setEditRuleForm,
    editRuleErrors,
    handleUpdateRule,
    technicians,
    loadingTechs,
    techsError,
    loadTechnicians,
    techModalOpen,
    setTechModalOpen,
    techForm,
    setTechForm,
    techErrors,
    savingTech,
    handleCreateTechnician,
    createdTechCredentials,
    setCreatedTechCredentials,
    technicianById,
    technicianOptions,
    vehicleById,
    activeVehicleOptions,
    allVehicleOptions,
    vehiclesUnavailable,
    loadingActiveVehicles,
  };
}
