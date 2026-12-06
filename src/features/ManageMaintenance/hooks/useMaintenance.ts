import { useCallback, useEffect, useState, type FormEvent } from 'react';
import { useAuth } from '../../../shared/context/AuthContext';
import { useToast } from '../../../shared/context/ToastContext';
import type {
  MaintenanceOrder,
  MaintenanceRule,
  NormalizedApiError,
  Technician,
} from '../../../shared/types/domain';
import { normalizeApiError } from '../../../shared/utils/errorHandler';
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
  updateMaintenanceRule,
  updateMaintenanceStatus,
} from '../services/maintenanceService';
import {
  validateNewOrder,
  validateNewRule,
  validateTechnician,
} from '../utils/maintenanceUtils';

export type MaintenanceTab = 'orders' | 'rules' | 'technicians';

export function useMaintenance() {
  const { session } = useAuth();
  const toast = useToast();
  const isAdmin = session?.role === 'FLEET_ADMIN';
  const isTechnician = session?.role === 'MAINTENANCE_TECHNICIAN';

  const [activeTab, setActiveTab] = useState<MaintenanceTab>('orders');
  const [orders, setOrders] = useState<MaintenanceOrder[]>([]);
  const [ordersTotal, setOrdersTotal] = useState(0);
  const [ordersPage, setOrdersPage] = useState(0);
  const [statusFilter, setStatusFilter] = useState('ALL');
  const [typeFilter, setTypeFilter] = useState('ALL');
  const [loadingOrders, setLoadingOrders] = useState(true);
  const [ordersError, setOrdersError] = useState<NormalizedApiError | null>(null);

  const [selectedOrder, setSelectedOrder] = useState<MaintenanceOrder | null>(null);
  const [loadingDetail, setLoadingDetail] = useState(false);

  const [logType, setLogType] = useState('AVANCE');
  const [logNotes, setLogNotes] = useState('');
  const [logCost, setLogCost] = useState('');
  const [savingLog, setSavingLog] = useState(false);

  const [confirmCompleteOpen, setConfirmCompleteOpen] = useState(false);
  const [updatingStatus, setUpdatingStatus] = useState(false);

  // Admin: crear orden
  const [orderModalOpen, setOrderModalOpen] = useState(false);
  const [orderForm, setOrderForm] = useState({
    vehicle_id: '',
    maintenance_type: 'PREVENTIVO',
    description: '',
    technician_id: '',
  });
  const [orderFormErrors, setOrderFormErrors] = useState<Record<string, string>>({});
  const [creatingOrder, setCreatingOrder] = useState(false);

  // Reglas preventivas
  const [rules, setRules] = useState<MaintenanceRule[]>([]);
  const [loadingRules, setLoadingRules] = useState(false);
  const [rulesError, setRulesError] = useState<NormalizedApiError | null>(null);
  const [ruleModalOpen, setRuleModalOpen] = useState(false);
  const [ruleForm, setRuleForm] = useState({
    scope_type: 'CATEGORIA',
    vehicle_category: 'PICKUP_TRUCK',
    vehicle_id: '',
    mileage_interval_km: '10000',
    time_interval_days: '180',
  });
  const [ruleErrors, setRuleErrors] = useState<Record<string, string>>({});
  const [savingRule, setSavingRule] = useState(false);

  // Técnicos
  const [technicians, setTechnicians] = useState<Technician[]>([]);
  const [loadingTechs, setLoadingTechs] = useState(false);
  const [techsError, setTechsError] = useState<NormalizedApiError | null>(null);
  const [techModalOpen, setTechModalOpen] = useState(false);
  const [techForm, setTechForm] = useState({ name: '', email: '', phone_number: '' });
  const [techErrors, setTechErrors] = useState<Record<string, string>>({});
  const [savingTech, setSavingTech] = useState(false);
  const [assignTechId, setAssignTechId] = useState('');

  const loadOrders = useCallback(async () => {
    setLoadingOrders(true);
    setOrdersError(null);
    try {
      const res = await listMaintenanceOrders({
        onlyMine: isTechnician,
        status: statusFilter,
        maintenance_type: typeFilter,
        page: ordersPage,
        size: 15,
      });
      setOrders(res.items);
      setOrdersTotal(res.total);
    } catch (err) {
      setOrdersError(normalizeApiError(err));
    } finally {
      setLoadingOrders(false);
    }
  }, [isTechnician, statusFilter, typeFilter, ordersPage]);

  const loadRules = useCallback(async () => {
    setLoadingRules(true);
    setRulesError(null);
    try {
      const list = await listMaintenanceRules();
      setRules(list);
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
      const list = await listTechnicians();
      setTechnicians(list);
    } catch (err) {
      setTechsError(normalizeApiError(err));
    } finally {
      setLoadingTechs(false);
    }
  }, []);

  useEffect(() => {
    loadOrders();
  }, [loadOrders]);

  useEffect(() => {
    if (isAdmin && activeTab === 'rules') loadRules();
    if (isAdmin && activeTab === 'technicians') loadTechnicians();
  }, [isAdmin, activeTab, loadRules, loadTechnicians]);

  const selectOrder = async (order: MaintenanceOrder) => {
    setSelectedOrder(order);
    setAssignTechId(order.technician_id ?? '');
    setLoadingDetail(true);
    try {
      const full = await getMaintenanceOrderDetail(order.id);
      setSelectedOrder(full);
    } catch {
      // conserva resumen
    } finally {
      setLoadingDetail(false);
    }
  };

  const handleAdvanceStatus = async (nextStatus: 'EN_PROCESO' | 'COMPLETADO') => {
    if (!selectedOrder) return;
    setUpdatingStatus(true);
    try {
      const updated = await updateMaintenanceStatus(selectedOrder.id, nextStatus);
      setSelectedOrder(updated);
      setConfirmCompleteOpen(false);
      toast.success(
        nextStatus === 'COMPLETADO' ? 'Orden finalizada y vehículo liberado' : 'Orden iniciada',
        `Estado actual: ${updated.status}.`,
      );
      await loadOrders();
    } catch (err) {
      toast.error('No se pudo cambiar el estado', normalizeApiError(err).message);
    } finally {
      setUpdatingStatus(false);
    }
  };

  const handleAddLog = async (event: FormEvent) => {
    event.preventDefault();
    if (!selectedOrder || !logNotes.trim()) return;
    setSavingLog(true);
    try {
      await addMaintenanceLog(selectedOrder.id, {
        log_type: logType,
        notes: logNotes.trim(),
        cost_delta: logCost !== '' ? Number(logCost) : undefined,
      });
      setLogNotes('');
      setLogCost('');
      toast.success('Registro añadido a la bitácora');
      await selectOrder(selectedOrder);
    } catch (err) {
      toast.error('No se pudo guardar en bitácora', normalizeApiError(err).message);
    } finally {
      setSavingLog(false);
    }
  };

  const handleAssignTechnician = async () => {
    if (!selectedOrder || !assignTechId.trim()) return;
    try {
      const updated = await assignOrderTechnician(selectedOrder.id, assignTechId.trim());
      setSelectedOrder(updated);
      toast.success('Técnico asignado a la orden');
      await loadOrders();
    } catch (err) {
      toast.error('No se pudo asignar el técnico', normalizeApiError(err).message);
    }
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
        technician_id: orderForm.technician_id.trim() || undefined,
      });
      toast.success('Orden manual creada', 'El vehículo se programará para ingreso a taller.');
      setOrderModalOpen(false);
      setOrderForm({ vehicle_id: '', maintenance_type: 'PREVENTIVO', description: '', technician_id: '' });
      await loadOrders();
    } catch (err) {
      toast.error('No se pudo crear la orden', normalizeApiError(err).message);
    } finally {
      setCreatingOrder(false);
    }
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
        mileage_interval_km: ruleForm.mileage_interval_km
          ? Number(ruleForm.mileage_interval_km)
          : undefined,
        time_interval_days: ruleForm.time_interval_days
          ? Number(ruleForm.time_interval_days)
          : undefined,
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

  const handleToggleRule = async (rule: MaintenanceRule) => {
    try {
      await updateMaintenanceRule(rule.id, { is_active: !rule.is_active });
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
      await createTechnician({
        name: techForm.name.trim(),
        email: techForm.email.trim(),
        phone_number: techForm.phone_number.trim() || undefined,
      });
      toast.success('Técnico registrado correctamente');
      setTechModalOpen(false);
      setTechForm({ name: '', email: '', phone_number: '' });
      await loadTechnicians();
    } catch (err) {
      toast.error('No se pudo registrar el técnico', normalizeApiError(err).message);
    } finally {
      setSavingTech(false);
    }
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
    statusFilter,
    setStatusFilter: (v: string) => {
      setStatusFilter(v);
      setOrdersPage(0);
    },
    typeFilter,
    setTypeFilter: (v: string) => {
      setTypeFilter(v);
      setOrdersPage(0);
    },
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
    savingLog,
    handleAddLog,
    confirmCompleteOpen,
    setConfirmCompleteOpen,
    updatingStatus,
    handleAdvanceStatus,
    assignTechId,
    setAssignTechId,
    handleAssignTechnician,
    orderModalOpen,
    setOrderModalOpen,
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
    ruleForm,
    setRuleForm,
    ruleErrors,
    savingRule,
    handleCreateRule,
    handleToggleRule,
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
  };
}
