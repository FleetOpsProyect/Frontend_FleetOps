import { FiKey, FiLock, FiUserPlus } from 'react-icons/fi';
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
  } = useUsers();

  const columns: TableColumn<ManagedUserRecord>[] = [
    {
      key: 'name',
      header: 'Usuario',
      render: (row) => (
        <div className="min-w-0">
          <p className="truncate text-xs font-medium text-slate-900">{row.full_name}</p>
          <p className="truncate text-[11px] text-slate-500">{row.email}</p>
        </div>
      ),
    },
    {
      key: 'username',
      header: 'Acceso Cognito',
      render: (row) => (
        <span className="font-mono text-xs text-slate-800">{row.username}</span>
      ),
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
      key: 'storage',
      header: 'Registro',
      render: (row) => (
        <div className="text-xs">
          <p className="text-slate-700">
            {row.persisted_in_db ? 'BD + Cognito' : 'Solo Cognito'}
          </p>
          {row.entity_id ? (
            <CopyableId value={row.entity_id} short />
          ) : null}
        </div>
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
        subtitle="Creación de cuentas corporativas por rol (técnicos, conductores, empleados, gerencia y administradores)."
        actions={
          <Button
            size="sm"
            onClick={openCreate}
            icon={<FiUserPlus className="h-3.5 w-3.5" />}
          >
            Nuevo usuario
          </Button>
        }
      />

      {/* Filtros simples (sin tarjetas KPI) */}
      <div className="mb-4 grid grid-cols-1 gap-3 rounded-lg border border-slate-200 bg-white p-4 sm:grid-cols-2 lg:grid-cols-3 lg:items-end">
        <Input
          label="Buscar usuario"
          name="userSearch"
          placeholder="Nombre, usuario, correo o código…"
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
        emptyTitle="Sin usuarios creados en este equipo"
        emptyDescription="Crea técnicos, conductores, empleados, gerentes o administradores desde el botón Nuevo usuario."
      />

      {/* Modal: Crear usuario */}
      <Modal
        open={createOpen}
        onClose={() => setCreateOpen(false)}
        title="Crear usuario corporativo"
        subtitle="Conductores y técnicos se guardan en su microservicio y en Cognito; los demás roles solo en Cognito."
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
            label="Nombre de usuario en Cognito (opcional)"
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
            <Button onClick={closeRevealModal}>Cerrar</Button>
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
                <CopyableId value={unlockedUser.password} labelPrefix="Contraseña" />
              </dd>
            </div>
            {unlockedUser.entity_id ? (
              <div className="rounded-md border border-slate-200 bg-slate-50 p-3">
                <dt className="text-slate-500">ID en microservicio</dt>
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
