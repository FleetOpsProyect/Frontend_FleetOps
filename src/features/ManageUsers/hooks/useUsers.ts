import { useCallback, useEffect, useMemo, useState, type FormEvent } from 'react';
import { useAuth } from '../../../shared/context/AuthContext';
import { useToast } from '../../../shared/context/ToastContext';
import { authenticateWithCognito } from '../../../shared/services/cognitoService';
import type { NormalizedApiError, UserRole } from '../../../shared/types/domain';
import { normalizeApiError } from '../../../shared/utils/errorHandler';
import { createDriver } from '../../ManageDriversDocs/services/driversDocsService';
import {
  createTechnicianRecord,
  listCognitoUsers,
  provisionCognitoUser,
  resetCognitoUserPassword,
} from '../services/usersService';
import {
  readPasswordLocalCache,
  savePasswordToLocalCache,
  validateCreateUserForm,
  type ManagedUserRecord,
} from '../utils/usersUtils';

const INITIAL_FORM = {
  role: 'EMPLOYEE' as UserRole,
  full_name: '',
  email: '',
  username: '',
  phone: '',
  document_number: '',
};

export function useUsers() {
  const { session } = useAuth();
  const toast = useToast();

  const [users, setUsers] = useState<ManagedUserRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<NormalizedApiError | null>(null);
  const [roleFilter, setRoleFilter] = useState('ALL');
  const [search, setSearch] = useState('');

  // Modal crear usuario
  const [createOpen, setCreateOpen] = useState(false);
  const [form, setForm] = useState(INITIAL_FORM);
  const [formErrors, setFormErrors] = useState<Record<string, string>>({});
  const [creating, setCreating] = useState(false);

  // Modal de verificación de contraseña admin para ver/restablecer credenciales
  const [revealTarget, setRevealTarget] = useState<ManagedUserRecord | null>(null);
  const [adminPassword, setAdminPassword] = useState('');
  const [verifyingAdmin, setVerifyingAdmin] = useState(false);
  const [verifyError, setVerifyError] = useState<string | null>(null);
  const [unlockedUser, setUnlockedUser] = useState<ManagedUserRecord | null>(null);
  const [resettingPassword, setResettingPassword] = useState(false);

  const loadUsers = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await listCognitoUsers();
      const cachedPasswords = readPasswordLocalCache();
      const merged: ManagedUserRecord[] = res.items.map((item) => ({
        id: item.id,
        username: item.username,
        full_name: item.full_name,
        email: item.email,
        role: item.role,
        entity_id: item.entity_id ?? null,
        persisted_in_db: item.persisted_in_db,
        enabled: item.enabled,
        status: item.status,
        created_at: item.created_at,
        password: cachedPasswords[item.username] ?? null,
      }));
      setUsers(merged);
    } catch (err) {
      setError(normalizeApiError(err));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadUsers();
  }, [loadUsers]);

  const openCreate = () => {
    setForm(INITIAL_FORM);
    setFormErrors({});
    setCreateOpen(true);
  };

  const handleCreate = async (event: FormEvent) => {
    event.preventDefault();
    const errors = validateCreateUserForm(form);
    setFormErrors(errors);
    if (Object.keys(errors).length > 0) return;

    setCreating(true);
    try {
      let entityId: string | null = null;
      let persistedInDb = false;

      if (form.role === 'DRIVER') {
        const createdDriver = await createDriver({
          full_name: form.full_name.trim(),
          document_number: form.document_number.trim(),
          email: form.email.trim(),
          phone: form.phone.trim() || undefined,
        });
        entityId = createdDriver.id;
        persistedInDb = true;
      } else if (form.role === 'MAINTENANCE_TECHNICIAN') {
        const createdTech = await createTechnicianRecord({
          name: form.full_name.trim(),
          email: form.email.trim(),
          phone_number: form.phone.trim() || undefined,
        });
        entityId = createdTech.id;
        persistedInDb = true;
      }

      try {
        const provisioned = await provisionCognitoUser({
          role: form.role,
          username:
            form.username.trim() ||
            (form.role === 'DRIVER' && form.document_number.trim()
              ? `driver_${form.document_number.trim()}`
              : undefined),
          full_name: form.full_name.trim(),
          email: form.email.trim(),
          entity_id: entityId || undefined,
        });

        savePasswordToLocalCache(provisioned.username, provisioned.password);

        const record: ManagedUserRecord = {
          id: provisioned.username,
          full_name: form.full_name.trim(),
          email: form.email.trim(),
          phone: form.phone.trim() || undefined,
          document_number: form.document_number.trim() || undefined,
          role: form.role,
          username: provisioned.username,
          password: provisioned.password,
          entity_id: entityId,
          persisted_in_db: persistedInDb,
          enabled: true,
          status: 'CONFIRMED',
          created_at: new Date().toISOString(),
        };

        setUsers((prev) => [record, ...prev.filter((u) => u.username !== record.username)]);

        if (navigator.clipboard && window.isSecureContext) {
          await navigator.clipboard.writeText(provisioned.password).catch(() => {});
        }

        setCreateOpen(false);
        setUnlockedUser(record);
        toast.success(
          'Usuario creado correctamente',
          `Usuario: ${provisioned.username}. Contraseña copiada al portapapeles.`,
        );
        void loadUsers();
      } catch (cognitoErr) {
        toast.error(
          persistedInDb
            ? 'Registro guardado en BD, pero falló la creación de acceso'
            : 'No se pudo crear el usuario',
          normalizeApiError(cognitoErr).message,
        );
        if (persistedInDb) {
          setCreateOpen(false);
        }
      }
    } catch (err) {
      const normalized = normalizeApiError(err);
      setFormErrors((prev) => ({ ...prev, ...normalized.fields }));
      toast.error('No se pudo registrar el usuario', normalized.message);
    } finally {
      setCreating(false);
    }
  };

  const openRevealModal = (user: ManagedUserRecord) => {
    setRevealTarget(user);
    setUnlockedUser(null);
    setAdminPassword('');
    setVerifyError(null);
  };

  const closeRevealModal = () => {
    setRevealTarget(null);
    setUnlockedUser(null);
    setAdminPassword('');
    setVerifyError(null);
  };

  const handleVerifyAdminPassword = async (event: FormEvent) => {
    event.preventDefault();
    if (!revealTarget || !session) return;
    if (!adminPassword.trim()) {
      setVerifyError('Ingresa tu contraseña de administrador para continuar.');
      return;
    }

    setVerifyingAdmin(true);
    setVerifyError(null);
    try {
      await authenticateWithCognito(session.username, adminPassword);
      const cached = readPasswordLocalCache()[revealTarget.username] ?? revealTarget.password ?? null;
      setUnlockedUser({ ...revealTarget, password: cached });
      setAdminPassword('');
    } catch {
      setVerifyError('Contraseña de administrador incorrecta.');
    } finally {
      setVerifyingAdmin(false);
    }
  };

  const handleResetUserPassword = async () => {
    if (!unlockedUser) return;
    setResettingPassword(true);
    try {
      const res = await resetCognitoUserPassword(unlockedUser.username);
      savePasswordToLocalCache(res.username, res.password);
      const updated: ManagedUserRecord = { ...unlockedUser, password: res.password };
      setUnlockedUser(updated);
      setUsers((prev) =>
        prev.map((u) => (u.username === res.username ? { ...u, password: res.password } : u)),
      );
      if (navigator.clipboard && window.isSecureContext) {
        await navigator.clipboard.writeText(res.password).catch(() => {});
      }
      toast.success(
        'Contraseña restablecida',
        `Nueva contraseña para ${res.username} copiada al portapapeles.`,
      );
    } catch (err) {
      toast.error('No se pudo restablecer la contraseña', normalizeApiError(err).message);
    } finally {
      setResettingPassword(false);
    }
  };

  const filteredUsers = useMemo(() => {
    const q = search.trim().toLowerCase();
    return users.filter((u) => {
      if (roleFilter !== 'ALL' && u.role !== roleFilter) return false;
      if (!q) return true;
      return (
        u.full_name.toLowerCase().includes(q) ||
        u.email.toLowerCase().includes(q) ||
        u.username.toLowerCase().includes(q) ||
        (u.entity_id ?? '').toLowerCase().includes(q)
      );
    });
  }, [users, roleFilter, search]);

  return {
    adminUsername: session?.username ?? 'admin',
    users: filteredUsers,
    loading,
    error,
    loadUsers,
    roleFilter,
    setRoleFilter,
    search,
    setSearch,
    createOpen,
    setCreateOpen,
    openCreate,
    form,
    setForm,
    formErrors,
    creating,
    handleCreate,
    revealTarget,
    unlockedUser,
    adminPassword,
    setAdminPassword,
    verifyingAdmin,
    verifyError,
    resettingPassword,
    openRevealModal,
    closeRevealModal,
    handleVerifyAdminPassword,
    handleResetUserPassword,
  };
}
