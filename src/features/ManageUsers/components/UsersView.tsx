import { FiKey, FiLock, FiRefreshCw, FiRotateCw, FiUserPlus } from 'react-icons/fi';
import { AlertBanner } from '../../../shared/components/AlertBanner';
import { Button } from '../../../shared/components/Button';
import { CopyableId } from '../../../shared/components/CopyableId';
import { CustomSelect } from '../../../shared/components/CustomSelect';
import { DataTable, type TableColumn } from '../../../shared/components/DataTable';
import { Input } from '../../../shared/components/Input';
import { Modal } from '../../../shared/components/Modal';
import { PageHeader } from '../../../shared/components/PageHeader';
import { RowActionMenu } from '../../../shared/components/RowActionMenu';
import { StatusText } from '../../../shared/components/StatusText';
import type { UserRole } from '../../../shared/types/domain';
import { formatDateTime } from '../../../shared/utils/formatters';
import { getRoleLabel } from '../../../shared/utils/roles';
import { useUsers } from '../hooks/useUsers';
import {
  USER_ROLE_FILTER_OPTIONS,
  USER_ROLE_OPTIONS,
  type ManagedUserRecord,
} from '../utils/usersUtils';
import '../styles/users.css';

export function UsersView() {
  const {
    adminUsername,
    users,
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
  } = useUsers();

  const columns: TableColumn<ManagedUserRecord>[] = [
    {
      key: 'name',
      header: 'Nombre',
      render: (row) => (
        <div className="min-w-0">
          <p className="truncate text-xs font-medium text-slate-900">{row.full_name}</p>
          {row.email ? (
            <p className="truncate text-[11px] text-slate-500">{row.email}</p>
          ) : null}
        </div>
      ),
    },
    {
      key: 'username',
      header: 'Usuario',
      render: (row) => <CopyableId value={row.username} labelPrefix="Usuario" />,
    },
    {
      key: 'role',
      header: 'Rol',
      render: (row) => (
        <StatusText
          label={getRoleLabel(row.role)}
          tone={
            row.role === 'FLEET_ADMIN'
              ? 'info'
              : row.role === 'DRIVER' || row.role === 'MAINTENANCE_TECHNICIAN'
                ? 'positive'
                : 'neutral'
          }
        />
      ),
    },
    {
      key: 'entity',
      header: 'ID',
      render: (row) =>
        row.entity_id ? (
          <CopyableId value={row.entity_id} short />
        ) : (
          <span className="text-xs text-slate-400">—</span>
        ),
    },
    {
      key: 'created',
      header: 'Creado',
      render: (row) => (
        <span className="text-xs text-slate-500 tabular-nums">
          {formatDateTime(row.created_at)}
        </span>
      ),
    },
    {
      key: 'actions',
      header: 'Acciones',
      align: 'right',
      render: (row) => (
        <RowActionMenu
          ariaLabel={`Acciones para ${row.username}`}
          actions={[
            {
              label: 'Ver credenciales',
              icon: <FiKey className="h-3.5 w-3.5" />,
              onClick: () => openRevealModal(row),
            },
          ]}
        />
      ),
    },
  ];

  return (
    <div>
      <PageHeader
        title="Usuarios y accesos"
        subtitle="Gestión de cuentas corporativas por rol (técnicos, conductores, empleados, gerencia y administradores)."
        actions={
          <>
            <Button
              variant="secondary"
              size="sm"
              onClick={loadUsers}
              icon={<FiRefreshCw className="h-3.5 w-3.5" />}
            >
              Actualizar
            </Button>
            <Button
              size="sm"
              onClick={openCreate}
              icon={<FiUserPlus className="h-3.5 w-3.5" />}
            >
              Nuevo usuario
            </Button>
          </>
        }
      />

      {error ? (
        <div className="mb-4">
          <AlertBanner variant="error" message={error.message} onRetry={loadUsers} />
        </div>
      ) : null}

      {/* Filtros simples (sin tarjetas KPI) */}
      <div className="mb-4 grid grid-cols-1 gap-3 rounded-lg border border-slate-200 bg-white p-4 sm:grid-cols-2 lg:grid-cols-3 lg:items-end">
        <Input
          label="Buscar usuario"
          name="userSearch"
          placeholder="Nombre, usuario, correo o ID…"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
        />
        <CustomSelect
          label="Rol"
          value={roleFilter}
          options={USER_ROLE_FILTER_OPTIONS}
          onChange={setRoleFilter}
        />
        <div className="flex items-end">
          {search || roleFilter !== 'ALL' ? (
            <Button
              variant="secondary"
              onClick={() => {
                setSearch('');
                setRoleFilter('ALL');
              }}
            >
              Limpiar filtros
            </Button>
          ) : null}
        </div>
      </div>

      <DataTable
        columns={columns}
        rows={users}
        rowKey={(row) => row.id}
        loading={loading}
        emptyTitle="Sin usuarios encontrados"
        emptyDescription="No hay usuarios que coincidan con el filtro o aún no se han registrado cuentas."
      />

      {/* Modal: Crear usuario */}
      <Modal
        open={createOpen}
        onClose={() => setCreateOpen(false)}
        title="Crear usuario corporativo"
        subtitle="Completa los datos para habilitar una cuenta de acceso en FleetOps."
        size="md"
        footer={
          <>
            <Button variant="secondary" onClick={() => setCreateOpen(false)} disabled={creating}>
              Cancelar
            </Button>
            <Button type="submit" form="create-managed-user-form" loading={creating}>
              {creating ? 'Creando usuario…' : 'Crear usuario'}
            </Button>
          </>
        }
      >
        <form id="create-managed-user-form" onSubmit={handleCreate} noValidate className="space-y-4">
          <CustomSelect
            label="Tipo de usuario / Rol"
            value={form.role}
            options={USER_ROLE_OPTIONS}
            onChange={(v) => setForm((p) => ({ ...p, role: v as UserRole }))}
            required
          />

          <Input
            label="Nombre completo"
            name="managedFullName"
            placeholder="Ej. Juan Pérez…"
            value={form.full_name}
            onChange={(e) => setForm((p) => ({ ...p, full_name: e.target.value }))}
            error={formErrors.full_name}
            required
          />

          <Input
            label="Correo electrónico"
            name="managedEmail"
            type="email"
            spellCheck={false}
            placeholder="juan.perez@fleetcorp.com.co…"
            value={form.email}
            onChange={(e) => setForm((p) => ({ ...p, email: e.target.value }))}
            error={formErrors.email}
            required
          />

          {form.role === 'DRIVER' ? (
            <Input
              label="Número de documento (6 a 10 dígitos)"
              name="managedDocumentNumber"
              inputMode="numeric"
              placeholder="Ej. 1144056789…"
              value={form.document_number}
              onChange={(e) => setForm((p) => ({ ...p, document_number: e.target.value }))}
              error={formErrors.document_number}
              required
            />
          ) : null}

          {form.role === 'DRIVER' || form.role === 'MAINTENANCE_TECHNICIAN' ? (
            <Input
              label="Teléfono (opcional)"
              name="managedPhone"
              type="tel"
              placeholder="Ej. +573001234567…"
              value={form.phone}
              onChange={(e) => setForm((p) => ({ ...p, phone: e.target.value }))}
            />
          ) : null}

          <Input
            label="Nombre de usuario (opcional)"
            name="managedUsername"
            placeholder="Si lo dejas vacío se genera automáticamente…"
            value={form.username}
            onChange={(e) => setForm((p) => ({ ...p, username: e.target.value }))}
            error={formErrors.username}
          />
        </form>
      </Modal>

      {/* Modal: Verificación de contraseña de admin / Credenciales desbloqueadas */}
      <Modal
        open={Boolean(revealTarget || unlockedUser)}
        onClose={closeRevealModal}
        title={
          unlockedUser
            ? `Credenciales de ${unlockedUser.full_name}`
            : 'Verificación de administrador'
        }
        subtitle={
          unlockedUser
            ? `Rol: ${getRoleLabel(unlockedUser.role)}`
            : `Ingresa la contraseña de ${adminUsername} para consultar las credenciales.`
        }
        size="sm"
        footer={
          unlockedUser ? (
            <div className="flex w-full items-center justify-between gap-2">
              <Button
                variant="secondary"
                size="sm"
                loading={resettingPassword}
                onClick={handleResetUserPassword}
                icon={<FiRotateCw className="h-3.5 w-3.5" />}
              >
                {unlockedUser.password ? 'Regenerar clave' : 'Generar nueva clave'}
              </Button>
              <Button onClick={closeRevealModal}>Cerrar</Button>
            </div>
          ) : (
            <>
              <Button variant="secondary" onClick={closeRevealModal} disabled={verifyingAdmin}>
                Cancelar
              </Button>
              <Button
                type="submit"
                form="verify-admin-password-form"
                loading={verifyingAdmin}
                icon={<FiLock className="h-3.5 w-3.5" />}
              >
                {verifyingAdmin ? 'Verificando…' : 'Verificar y ver'}
              </Button>
            </>
          )
        }
      >
        {unlockedUser ? (
          <dl className="space-y-3 text-xs">
            <div className="rounded-md border border-slate-200 bg-slate-50 p-3">
              <dt className="text-slate-500">Usuario de acceso</dt>
              <dd className="mt-1">
                <CopyableId value={unlockedUser.username} labelPrefix="Usuario" />
              </dd>
            </div>
            <div className="rounded-md border border-slate-200 bg-slate-50 p-3">
              <dt className="text-slate-500">Contraseña</dt>
              <dd className="mt-1">
                {unlockedUser.password ? (
                  <CopyableId value={unlockedUser.password} labelPrefix="Contraseña" />
                ) : (
                  <p className="text-xs text-slate-600">
                    Por seguridad, las contraseñas anteriores no son visibles. Usa{' '}
                    <span className="font-medium text-slate-900">Generar nueva clave</span> para
                    asignar y copiar una nueva contraseña inmediata.
                  </p>
                )}
              </dd>
            </div>
            {unlockedUser.entity_id ? (
              <div className="rounded-md border border-slate-200 bg-slate-50 p-3">
                <dt className="text-slate-500">ID</dt>
                <dd className="mt-1">
                  <CopyableId value={unlockedUser.entity_id} />
                </dd>
              </div>
            ) : null}
          </dl>
        ) : (
          <form
            id="verify-admin-password-form"
            onSubmit={handleVerifyAdminPassword}
            noValidate
            className="space-y-3.5"
          >
            {verifyError ? <AlertBanner variant="error" message={verifyError} /> : null}
            <Input
              label={`Contraseña de ${adminUsername}`}
              name="verifyAdminPassword"
              type="password"
              autoComplete="current-password"
              placeholder="Ingresa tu contraseña de administrador…"
              value={adminPassword}
              onChange={(e) => setAdminPassword(e.target.value)}
              required
            />
          </form>
        )}
      </Modal>
    </div>
  );
}
