import {
  FiCheckCircle,
  FiEdit2,
  FiFileText,
  FiHeart,
  FiRefreshCw,
  FiUserPlus,
} from 'react-icons/fi';
import { AlertBanner } from '../../../shared/components/AlertBanner';
import { Button } from '../../../shared/components/Button';
import { CopyableId } from '../../../shared/components/CopyableId';
import { CustomSelect } from '../../../shared/components/CustomSelect';
import { DataTable, type TableColumn } from '../../../shared/components/DataTable';
import { EntityDocumentsPanel } from '../../../shared/components/EntityDocumentsPanel';
import { Input } from '../../../shared/components/Input';
import { Modal } from '../../../shared/components/Modal';
import { PageHeader } from '../../../shared/components/PageHeader';
import { RowActionMenu, type RowActionItem } from '../../../shared/components/RowActionMenu';
import { StatusText } from '../../../shared/components/StatusText';
import { TextArea } from '../../../shared/components/TextArea';
import type { Driver } from '../../../shared/types/domain';
import { formatDate } from '../../../shared/utils/formatters';
import { useDriversDocs } from '../hooks/useDriversDocs';
import { DRIVER_STATUS_OPTIONS } from '../utils/driversDocsValidation';
import '../styles/driversDocs.css';

export function DriversDocsView() {
  const {
    canEdit,
    drivers,
    driversPage,
    setDriversPage,
    driversTotal,
    driverSearch,
    setDriverSearch,
    driverStatusFilter,
    setDriverStatusFilter,
    driverValidUntil,
    setDriverValidUntil,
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
  } = useDriversDocs();

  const driverColumns: TableColumn<Driver>[] = [
    {
      key: 'name',
      header: 'Conductor',
      render: (row) => (
        <div>
          <p className="text-sm font-medium text-slate-900">{row.full_name}</p>
          <p className="text-xs text-slate-500">{row.email}</p>
        </div>
      ),
    },
    {
      key: 'doc',
      header: 'Documento',
      render: (row) => (
        <span className="text-xs text-slate-700 tabular-nums">{row.document_number}</span>
      ),
    },
    {
      key: 'license',
      header: 'Licencia de conducción',
      render: (row) => {
        const lic = licenseByDriverId[row.id];
        if (!lic) {
          return <StatusText label="Sin registrar" tone="danger" />;
        }
        return (
          <div className="space-y-0.5">
            <StatusText status={lic.status} />
            <p className="text-[11px] text-slate-500 tabular-nums">
              {lic.license_category ? `Cat. ${lic.license_category} · ` : ''}
              Vence {formatDate(lic.expiration_date)}
            </p>
          </div>
        );
      },
    },
    {
      key: 'status',
      header: 'Estado',
      render: (row) => <StatusText status={row.status} />,
    },
    {
      key: 'actions',
      header: 'Acciones',
      align: 'right',
      render: (row) => {
        const actions: RowActionItem[] = [
          {
            label: 'Gestionar licencia',
            icon: <FiFileText className="h-3.5 w-3.5" />,
            onClick: () => setDocsTarget(row),
          },
          ...(canEdit
            ? [
                {
                  label: 'Editar datos',
                  icon: <FiEdit2 className="h-3.5 w-3.5" />,
                  onClick: () => openEditDriver(row),
                },
              ]
            : []),
          ...(canEdit && row.status.toUpperCase() === 'MEDICAL_HOLD_INCIDENT'
            ? [
                {
                  label: 'Registrar alta médica',
                  icon: <FiHeart className="h-3.5 w-3.5" />,
                  onClick: () => setMedicalTarget(row),
                },
              ]
            : []),
        ];
        return <RowActionMenu actions={actions} ariaLabel={`Acciones para ${row.full_name}`} />;
      },
    },
  ];

  return (
    <div>
      <PageHeader
        title="Directorio de conductores"
        subtitle="Gestión de conductores, estado de licencia en tiempo real, renovaciones y alta médica."
        actions={
          <>
            <Button
              variant="secondary"
              size="sm"
              onClick={() => {
                loadDrivers();
                loadDriverLicenses();
              }}
              icon={<FiRefreshCw className="h-3.5 w-3.5" />}
            >
              Actualizar
            </Button>
            {canEdit ? (
              <Button
                size="sm"
                onClick={openCreateDriver}
                icon={<FiUserPlus className="h-3.5 w-3.5" />}
              >
                Registrar conductor
              </Button>
            ) : null}
          </>
        }
      />

      <div className="space-y-4">
        <div className="grid grid-cols-1 gap-3 rounded-lg border border-slate-200 bg-white p-4 sm:grid-cols-2 lg:grid-cols-4 lg:items-end">
          <Input
            label="Buscar conductor"
            name="driverSearch"
            placeholder="Nombre, cédula, correo o código…"
            value={driverSearch}
            onChange={(e) => setDriverSearch(e.target.value)}
          />
          <CustomSelect
            label="Estado de conductor"
            value={driverStatusFilter}
            options={DRIVER_STATUS_OPTIONS}
            onChange={setDriverStatusFilter}
          />
          <Input
            label="Licencia vigente hasta"
            name="driverValidUntil"
            type="date"
            value={driverValidUntil}
            onChange={(e) => setDriverValidUntil(e.target.value)}
          />
          <div className="flex items-end">
            {driverSearch || driverValidUntil || driverStatusFilter !== 'ALL' ? (
              <Button
                variant="secondary"
                onClick={() => {
                  setDriverSearch('');
                  setDriverStatusFilter('ALL');
                  setDriverValidUntil('');
                }}
              >
                Limpiar filtros
              </Button>
            ) : null}
          </div>
        </div>

        {driversError ? (
          <AlertBanner
            variant="error"
            title="Error al consultar conductores"
            message={driversError.message}
            onRetry={loadDrivers}
          />
        ) : null}

        <DataTable
          columns={driverColumns}
          rows={drivers}
          rowKey={(row) => row.id}
          loading={loadingDrivers}
          page={driverValidUntil ? undefined : driversPage}
          size={driverValidUntil ? undefined : 15}
          total={driverValidUntil ? undefined : driversTotal}
          onPageChange={setDriversPage}
          emptyTitle="Sin conductores registrados"
          emptyDescription="Registra conductores autorizados para habilitar asignaciones de flota."
        />
      </div>

      {/* Modal: Documentos del conductor (ver estado, agregar, editar, renovar, anular) */}
      <Modal
        open={Boolean(docsTarget)}
        onClose={() => setDocsTarget(null)}
        title={docsTarget ? `Documentación de ${docsTarget.full_name}` : 'Documentación'}
        subtitle={
          docsTarget
            ? `C.C. ${docsTarget.document_number} · ${docsTarget.email}`
            : undefined
        }
        size="lg"
        footer={
          <Button variant="secondary" onClick={() => setDocsTarget(null)}>
            Cerrar
          </Button>
        }
      >
        {docsTarget ? (
          <div className="space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2 rounded-md border border-slate-100 bg-slate-50 px-3.5 py-2.5 text-xs">
              <span className="text-slate-500">Código de conductor</span>
              <CopyableId value={docsTarget.id} />
            </div>
            <EntityDocumentsPanel
              ownerType="DRIVER"
              ownerId={docsTarget.id}
              ownerLabel={`${docsTarget.full_name} (${docsTarget.document_number})`}
              canEdit={canEdit}
              onDocumentsChanged={() => {
                loadDrivers();
                loadDriverLicenses();
              }}
            />
          </div>
        ) : null}
      </Modal>

      {/* Modal: Crear / Editar Conductor */}
      <Modal
        open={Boolean(driverModalMode)}
        onClose={() => setDriverModalMode(null)}
        title={driverModalMode === 'create' ? 'Registrar conductor' : 'Editar datos del conductor'}
        subtitle={
          driverModalMode === 'create'
            ? 'El conductor inicia en estado Activo. Luego podrás registrar su licencia directamente desde la tabla.'
            : 'El documento de identidad y el estado operativo no se editan desde este formulario.'
        }
        footer={
          <>
            <Button
              variant="secondary"
              onClick={() => setDriverModalMode(null)}
              disabled={savingDriver}
            >
              Cancelar
            </Button>
            <Button type="submit" form="save-driver-form" loading={savingDriver}>
              {savingDriver ? 'Guardando…' : 'Guardar conductor'}
            </Button>
          </>
        }
      >
        <form id="save-driver-form" onSubmit={handleSaveDriver} noValidate className="space-y-4">
          <Input
            label="Nombre completo"
            name="full_name"
            placeholder="Ej. Carlos Andrés Pérez…"
            value={driverForm.full_name}
            onChange={(e) => setDriverForm((p) => ({ ...p, full_name: e.target.value }))}
            error={driverFormErrors.full_name}
            required
          />
          {driverModalMode === 'create' ? (
            <Input
              label="Número de documento (6 a 10 dígitos)"
              name="document_number"
              inputMode="numeric"
              placeholder="Ej. 1144056789…"
              value={driverForm.document_number}
              onChange={(e) => setDriverForm((p) => ({ ...p, document_number: e.target.value }))}
              error={driverFormErrors.document_number}
              required
            />
          ) : null}
          <Input
            label="Correo electrónico"
            name="email"
            type="email"
            spellCheck={false}
            placeholder="conductor@fleetcorp.com.co…"
            value={driverForm.email}
            onChange={(e) => setDriverForm((p) => ({ ...p, email: e.target.value }))}
            error={driverFormErrors.email}
            required
          />
          <Input
            label="Teléfono (opcional)"
            name="phone"
            type="tel"
            placeholder="Ej. 3001234567…"
            value={driverForm.phone}
            onChange={(e) => setDriverForm((p) => ({ ...p, phone: e.target.value }))}
          />
        </form>
      </Modal>

      {/* Modal: Alta médica */}
      <Modal
        open={Boolean(medicalTarget)}
        onClose={() => setMedicalTarget(null)}
        title="Registrar alta médica"
        subtitle={medicalTarget ? `Conductor: ${medicalTarget.full_name}` : undefined}
        size="sm"
        footer={
          <>
            <Button
              variant="secondary"
              onClick={() => setMedicalTarget(null)}
              disabled={releasingMedical}
            >
              Cancelar
            </Button>
            <Button
              onClick={handleConfirmMedicalRelease}
              loading={releasingMedical}
              icon={<FiCheckCircle className="h-3.5 w-3.5" />}
            >
              Confirmar alta médica
            </Button>
          </>
        }
      >
        <div className="space-y-4">
          <p className="text-xs leading-relaxed text-slate-600">
            Al registrar el alta médica se levanta la inhabilitación por incidente grave. Si los
            documentos del conductor están vigentes, volverá automáticamente a estado Activo.
          </p>
          <TextArea
            label="Notas del parte médico (opcional)"
            name="medicalNotes"
            maxLength={500}
            placeholder="Ej. Alta médica emitida por ARL sin restricciones…"
            value={medicalNotes}
            onChange={(e) => setMedicalNotes(e.target.value)}
          />
        </div>
      </Modal>

      {/* Modal: Credenciales Cognito generadas automáticamente */}
      <Modal
        open={Boolean(createdCredentials)}
        onClose={() => setCreatedCredentials(null)}
        title="Cuenta de acceso creada en Cognito"
        subtitle="La contraseña ya se copió automáticamente al portapapeles. Guárdala antes de cerrar."
        size="sm"
        footer={
          <Button onClick={() => setCreatedCredentials(null)}>
            Entendido
          </Button>
        }
      >
        {createdCredentials ? (
          <dl className="space-y-3 text-xs">
            <div className="rounded-md border border-slate-200 bg-slate-50 p-3">
              <dt className="text-slate-500">Usuario de acceso</dt>
              <dd className="mt-1">
                <CopyableId value={createdCredentials.username} labelPrefix="Usuario" />
              </dd>
            </div>
            <div className="rounded-md border border-slate-200 bg-slate-50 p-3">
              <dt className="text-slate-500">Contraseña asignada</dt>
              <dd className="mt-1">
                <CopyableId value={createdCredentials.password} labelPrefix="Contraseña" />
              </dd>
            </div>
            <div className="rounded-md border border-slate-200 bg-slate-50 p-3">
              <dt className="text-slate-500">ID vinculado (custom:driver_id)</dt>
              <dd className="mt-1">
                <CopyableId value={createdCredentials.driver_id} />
              </dd>
            </div>
          </dl>
        ) : null}
      </Modal>
    </div>
  );
}
