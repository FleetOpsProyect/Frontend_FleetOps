import { useMemo, useState, type FormEvent } from 'react';
import { useAuth } from '../../../shared/context/AuthContext';
import { useToast } from '../../../shared/context/ToastContext';
import { authenticateWithCognito } from '../../../shared/services/cognitoService';
import type { UserRole } from '../../../shared/types/domain';
import { normalizeApiError } from '../../../shared/utils/errorHandler';
import { createDriver } from '../../ManageDriversDocs/services/driversDocsService';
import { createTechnicianRecord, provisionCognitoUser } from '../services/usersService';
import { validateCreateUserForm, type ManagedUserRecord } from '../utils/usersUtils';

const MANAGED_USERS_STORAGE_KEY = 'fleetops_managed_users_v1';

function readStoredUsers(): ManagedUserRecord[] {
  try {
    const raw = localStorage.getItem(MANAGED_USERS_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? (parsed as ManagedUserRecord[]) : [];
  } catch {
    return [];
  }
}

function writeStoredUsers(records: ManagedUserRecord[]): void {
  try {
    localStorage.setItem(MANAGED_USERS_STORAGE_KEY, JSON.stringify(records));
  } catch {
    // Silencioso si localStorage está restringido
  }
}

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

  const [users, setUsers] = useState<ManagedUserRecord[]>(() => readStoredUsers());
  const [roleFilter, setRoleFilter] = useState('ALL');
  const [search, setSearch] = useState('');

  // Modal crear usuario
  const [createOpen, setCreateOpen] = useState(false);
  const [form, setForm] = useState(INITIAL_FORM);
  const [formErrors, setFormErrors] = useState<Record<string, string>>({});
  const [creating, setCreating] = useState(false);

  // Modal de verificación de contraseña admin para ver credenciales
  const [revealTarget, setRevealTarget] = useState<ManagedUserRecord | null>(null);
  const [adminPassword, setAdminPassword] = useState('');
  const [verifyingAdmin, setVerifyingAdmin] = useState(false);
  const [verifyError, setVerifyError] = useState<string | null>(null);
  const [unlockedUser, setUnlockedUser] = useState<ManagedUserRecord | null>(null);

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

        const record: ManagedUserRecord = {
          id: entityId || `${provisioned.username}-${Date.now()}`,
          full_name: form.full_name.trim(),
          email: form.email.trim(),
          phone: form.phone.trim() || undefined,
          document_number: form.document_number.trim() || undefined,
          role: form.role,
          username: provisioned.username,
          password: provisioned.password,
          entity_id: entityId,
          persisted_in_db: persistedInDb,
          created_at: new Date().toISOString(),
        };

        setUsers((prev) => {
          const next = [record, ...prev];
          writeStoredUsers(next);
          return next;
        });

        if (navigator.clipboard && window.isSecureContext) {
          await navigator.clipboard.writeText(provisioned.password).catch(() => {});
        }

        setCreateOpen(false);
        setUnlockedUser(record);
        toast.success(
          'Usuario creado correctamente',
          `Usuario: ${provisioned.username}. Contraseña copiada al portapapeles.`,
        );
      } catch (cognitoErr) {
        toast.error(
          persistedInDb
            ? 'Registro guardado en BD, pero falló Cognito'
            : 'No se pudo crear el usuario en Cognito',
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
      setUnlockedUser(revealTarget);
      setAdminPassword('');
    } catch {
      setVerifyError('Contraseña de administrador incorrecta.');
    } finally {
      setVerifyingAdmin(false);
    }
  };

  const filteredUsers = useMemo(() => {
    const q = search.trim().toLowerCase();
    return users.filter((u) => {
      if (roleFilter !== 'ALL' && u.role !== roleFilter) return false;
      if (!q) return true;
      const hay = [u.full_name, u.username, u.email, u.document_number, u.entity_id]
        .filter(Boolean)
        .join(' ')
        .toLowerCase();
      return hay.includes(q);
    });
  }, [users, roleFilter, search]);

  return {
    adminUsername: session?.username ?? 'admin',
    users: filteredUsers,
    totalCount: users.length,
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
    openRevealModal,
    closeRevealModal,
    handleVerifyAdminPassword,
  };
}
