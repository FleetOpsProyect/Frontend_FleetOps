import {
  FiCheckCircle,
  FiEdit2,
  FiFilePlus,
  FiHeart,
  FiRefreshCw,
  FiRepeat,
  FiSearch,
  FiUserPlus,
  FiXCircle,
} from 'react-icons/fi';
import { AlertBanner } from '../../../shared/components/AlertBanner';
import { Button } from '../../../shared/components/Button';
import { CustomSelect } from '../../../shared/components/CustomSelect';
import { DataTable, type TableColumn } from '../../../shared/components/DataTable';
import { Input } from '../../../shared/components/Input';
import { Modal } from '../../../shared/components/Modal';
import { PageHeader } from '../../../shared/components/PageHeader';
import { StatusText } from '../../../shared/components/StatusText';
import { TabNav } from '../../../shared/components/TabNav';
import { TextArea } from '../../../shared/components/TextArea';
import type {
  DocumentOwnerType,
  Driver,
  ExpiringDocumentItem,
  FleetDocument,
} from '../../../shared/types/domain';
import {
  formatDate,
  formatShortId,
  getDocumentTypeLabel,
} from '../../../shared/utils/formatters';
import { useDriversDocs, type DriversDocsTab } from '../hooks/useDriversDocs';
import {
  DOC_STATUS_FILTER_OPTIONS,
  DOC_TYPE_FILTER_OPTIONS,
  DOC_TYPE_OPTIONS,
  DRIVER_STATUS_OPTIONS,
  HORIZON_OPTIONS,
  LICENSE_CATEGORIES,
  OWNER_TYPE_OPTIONS,
} from '../utils/driversDocsValidation';
import '../styles/driversDocs.css';

export function DriversDocsView() {
  const {
    canEdit,
    activeTab,
    setActiveTab,
    drivers,
    driversPage,
    setDriversPage,
    driversTotal,
    driverStatusFilter,
    setDriverStatusFilter,
    driverValidUntil,
    setDriverValidUntil,
    loadingDrivers,
    driversError,
    loadDrivers,
    driverModalMode,
    setDriverModalMode,
    driverForm,
    setDriverForm,
    driverFormErrors,
    savingDriver,
    openCreateDriver,
    openEditDriver,
    handleSaveDriver,
    medicalTarget,
    setMedicalTarget,
    medicalNotes,
    setMedicalNotes,
    releasingMedical,
    handleConfirmMedicalRelease,
    documents,
    docsPage,
    setDocsPage,
    docsTotal,
    docOwnerFilter,
    setDocOwnerFilter,
    docTypeFilter,
    setDocTypeFilter,
    docStatusFilter,
    setDocStatusFilter,
    loadingDocs,
    docsError,
    loadDocuments,
    docModalOpen,
    setDocModalOpen,
    docForm,
    setDocForm,
    docFormErrors,
    savingDoc,
    handleSaveDocument,
    renewTarget,
    setRenewTarget,
    renewForm,
    setRenewForm,
    renewing,
    openRenewDoc,
    handleRenewDoc,
    cancelDocTarget,
    setCancelDocTarget,
    cancelReason,
    setCancelReason,
    cancellingDoc,
    handleCancelDocument,
    horizonDays,
    setHorizonDays,
    expiringDocs,
    loadingExpiring,
    expiringError,
    loadExpiring,
    complianceOwnerType,
    setComplianceOwnerType,
    complianceOwnerId,
    setComplianceOwnerId,
    complianceResult,
    checkingCompliance,
    handleCheckCompliance,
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
      key: 'phone',
      header: 'Teléfono',
      render: (row) => (
        <span className="text-xs text-slate-600 tabular-nums">{row.phone || '—'}</span>
      ),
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
      render: (row) => (
        <div className="inline-flex items-center gap-1">
          {canEdit ? (
            <Button
              variant="ghost"
              size="sm"
              onClick={() => openEditDriver(row)}
              icon={<FiEdit2 className="h-3.5 w-3.5" />}
            >
              Editar
            </Button>
          ) : null}
          {canEdit && row.status.toUpperCase() === 'MEDICAL_HOLD_INCIDENT' ? (
            <Button
              variant="secondary"
              size="sm"
              onClick={() => setMedicalTarget(row)}
              icon={<FiHeart className="h-3.5 w-3.5 text-[#15803D]" />}
            >
              Alta médica
            </Button>
          ) : null}
        </div>
      ),
    },
  ];

  const documentColumns: TableColumn<FleetDocument>[] = [
    {
      key: 'type',
      header: 'Documento',
      render: (row) => (
        <div>
          <p className="text-sm font-medium text-slate-900">
            {getDocumentTypeLabel(row.document_type)}
          </p>
          <p className="text-xs text-slate-500 tabular-nums">{row.document_number}</p>
        </div>
      ),
    },
    {
      key: 'owner',
      header: 'Propietario',
      render: (row) => (
        <div>
          <p className="text-xs font-medium text-slate-700">
            {row.owner_type === 'DRIVER' ? 'Conductor' : 'Vehículo'}
          </p>
          <p className="text-xs text-slate-500 tabular-nums" title={row.owner_id}>
            {formatShortId(row.owner_id)}
          </p>
        </div>
      ),
    },
    {
      key: 'entity',
      header: 'Entidad emisora',
      render: (row) => <span className="text-xs text-slate-600">{row.issuing_entity}</span>,
    },
    {
      key: 'expiration',
      header: 'Vencimiento',
      render: (row) => (
        <div className="text-xs tabular-nums">
          <p className="text-slate-800">{formatDate(row.expiration_date)}</p>
          {typeof row.days_remaining === 'number' ? (
            <p className="text-slate-500">
              {row.days_remaining >= 0
                ? `${row.days_remaining} días restantes`
                : `Vencido hace ${Math.abs(row.days_remaining)} días`}
            </p>
          ) : null}
        </div>
      ),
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
        if (!canEdit) return <span className="text-xs text-slate-400">—</span>;
        const finalState = ['REPLACED', 'CANCELLED'].includes(row.status.toUpperCase());
        if (finalState) return <span className="text-xs text-slate-400">Histórico</span>;
        return (
          <div className="inline-flex items-center gap-1">
            {row.document_type !== 'PROPERTY_CARD' ? (
              <Button
                variant="ghost"
                size="sm"
                onClick={() => openRenewDoc(row)}
                icon={<FiRepeat className="h-3.5 w-3.5 text-[#15803D]" />}
              >
                Renovar
              </Button>
            ) : null}
            <Button
              variant="ghost"
              size="sm"
              onClick={() => setCancelDocTarget(row)}
              className="text-red-700 hover:bg-red-50 hover:text-red-800"
              icon={<FiXCircle className="h-3.5 w-3.5" />}
            >
              Anular
            </Button>
          </div>
        );
      },
    },
  ];

  const expiringColumns: TableColumn<ExpiringDocumentItem>[] = [
    {
      key: 'owner',
      header: 'Vehículo / Conductor',
      render: (row) => (
        <span className="text-sm font-medium text-slate-900">
          {row.license_plate || row.full_name || formatShortId(row.owner_id)}
        </span>
      ),
    },
    {
      key: 'type',
      header: 'Tipo de documento',
      render: (row) => (
        <span className="text-xs text-slate-700">{getDocumentTypeLabel(row.document_type)}</span>
      ),
    },
    {
      key: 'exp',
      header: 'Fecha de vencimiento',
      render: (row) => (
        <span className="text-xs text-slate-700 tabular-nums">{formatDate(row.expiration_date)}</span>
      ),
    },
    {
      key: 'days',
      header: 'Días restantes',
      align: 'right',
      render: (row) => (
        <span className="text-xs font-semibold text-[#B45309] tabular-nums">
          {row.days_remaining} días
        </span>
      ),
    },
    {
      key: 'status',
      header: 'Estado',
      render: (row) => <StatusText status={row.status} />,
    },
  ];

  return (
    <div>
      <PageHeader
        title="Conductores y documentación legal"
        subtitle="Gestión de conductores, alta médica, SOAT, revisión tecnomecánica, tarjetas de propiedad y licencias."
        actions={
          canEdit ? (
            <>
              <Button
                variant="secondary"
                size="sm"
                onClick={openCreateDriver}
                icon={<FiUserPlus className="h-3.5 w-3.5" />}
              >
                Registrar conductor
              </Button>
              <Button
                size="sm"
                onClick={() => setDocModalOpen(true)}
                icon={<FiFilePlus className="h-3.5 w-3.5" />}
              >
                Registrar documento
              </Button>
            </>
          ) : null
        }
      />

      <TabNav
        activeTab={activeTab}
        onChange={(id) => setActiveTab(id as DriversDocsTab)}
        tabs={[
          { id: 'drivers', label: 'Directorio de conductores', count: driversTotal },
          { id: 'documents', label: 'Documentación legal', count: docsTotal || undefined },
          { id: 'compliance', label: 'Por vencer y cumplimiento' },
        ]}
      />

      {/* TAB 1: CONDUCTORES (G9) */}
      {activeTab === 'drivers' ? (
        <div className="space-y-4">
          <div className="grid grid-cols-1 gap-3 rounded-lg border border-slate-200 bg-white p-4 sm:grid-cols-3 lg:items-end">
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
            <div className="flex items-end gap-2">
              <Button
                variant="secondary"
                onClick={loadDrivers}
                icon={<FiRefreshCw className="h-3.5 w-3.5" />}
              >
                Actualizar
              </Button>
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
      ) : null}

      {/* TAB 2: DOCUMENTOS (G1) */}
      {activeTab === 'documents' ? (
        <div className="space-y-4">
          <div className="docs-filter-grid rounded-lg border border-slate-200 bg-white p-4">
            <CustomSelect
              label="Propietario"
              value={docOwnerFilter}
              options={OWNER_TYPE_OPTIONS}
              onChange={setDocOwnerFilter}
            />
            <CustomSelect
              label="Tipo de documento"
              value={docTypeFilter}
              options={DOC_TYPE_FILTER_OPTIONS}
              onChange={setDocTypeFilter}
            />
            <CustomSelect
              label="Estado"
              value={docStatusFilter}
              options={DOC_STATUS_FILTER_OPTIONS}
              onChange={setDocStatusFilter}
            />
            <div className="hidden lg:block" />
            <Button
              variant="secondary"
              onClick={loadDocuments}
              icon={<FiRefreshCw className="h-3.5 w-3.5" />}
            >
              Actualizar
            </Button>
          </div>

          {docsError ? (
            <AlertBanner
              variant="warning"
              title="Servicio de documentación no disponible"
              message={docsError.message}
              onRetry={loadDocuments}
            />
          ) : null}

          <DataTable
            columns={documentColumns}
            rows={documents}
            rowKey={(row) => row.document_id}
            loading={loadingDocs}
            page={docsPage}
            size={15}
            total={docsTotal}
            onPageChange={setDocsPage}
            emptyTitle="Sin documentos registrados"
            emptyDescription="Registra SOAT, tecnomecánica, tarjeta de propiedad o licencias de conducción."
          />
        </div>
      ) : null}

      {/* TAB 3: POR VENCER Y CUMPLIMIENTO (G1) */}
      {activeTab === 'compliance' ? (
        <div className="space-y-6">
          <section className="rounded-lg border border-slate-200 bg-white p-5">
            <h2 className="text-sm font-semibold text-slate-900">
              Verificador de cumplimiento documental obligatorio
            </h2>
            <p className="mt-0.5 text-xs text-slate-500">
              Comprueba si un vehículo (SOAT, Tecnomecánica y Tarjeta de propiedad) o conductor
              (Licencia) cumple con su documentación vigente hoy.
            </p>
            <form
              onSubmit={handleCheckCompliance}
              className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-12 sm:items-end"
            >
              <div className="sm:col-span-3">
                <CustomSelect
                  label="Tipo de entidad"
                  value={complianceOwnerType}
                  options={[
                    { value: 'VEHICLE', label: 'Vehículo' },
                    { value: 'DRIVER', label: 'Conductor' },
                  ]}
                  onChange={(v) => setComplianceOwnerType(v as DocumentOwnerType)}
                />
              </div>
              <div className="sm:col-span-6">
                <Input
                  label="Código de vehículo o conductor"
                  name="complianceOwnerId"
                  placeholder="Ej. 3451d013-5675-46ad-b25b-55dd78572976…"
                  value={complianceOwnerId}
                  onChange={(e) => setComplianceOwnerId(e.target.value)}
                />
              </div>
              <div className="sm:col-span-3">
                <Button
                  type="submit"
                  loading={checkingCompliance}
                  className="w-full"
                  icon={<FiSearch className="h-3.5 w-3.5" />}
                >
                  Verificar
                </Button>
              </div>
            </form>

            {complianceResult ? (
              <div className="mt-4 rounded-md border border-slate-200 bg-slate-50 p-4 text-xs">
                <div className="flex items-center justify-between">
                  <span className="font-semibold text-slate-900">
                    Resultado evaluado al {formatDate(complianceResult.evaluated_on)}
                  </span>
                  <StatusText
                    label={complianceResult.compliant ? 'Cumple documentación' : 'No cumple'}
                    tone={complianceResult.compliant ? 'positive' : 'danger'}
                  />
                </div>
                {complianceResult.missing_documents.length > 0 ? (
                  <p className="mt-2 text-[#B91C1C]">
                    Faltantes o vencidos:{' '}
                    {complianceResult.missing_documents.map(getDocumentTypeLabel).join(', ')}
                  </p>
                ) : null}
              </div>
            ) : null}
          </section>

          <section className="space-y-3">
            <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
              <h2 className="text-sm font-semibold text-slate-900">Documentos próximos a vencer</h2>
              <div className="flex flex-wrap items-center gap-2">
                <div className="w-full sm:w-44">
                  <CustomSelect
                    value={horizonDays}
                    options={HORIZON_OPTIONS}
                    onChange={setHorizonDays}
                  />
                </div>
                <Button
                  variant="secondary"
                  size="sm"
                  onClick={loadExpiring}
                  icon={<FiRefreshCw className="h-3.5 w-3.5" />}
                >
                  Consultar
                </Button>
              </div>
            </div>

            {expiringError ? (
              <AlertBanner
                variant="warning"
                title="No se pudieron consultar los vencimientos"
                message={expiringError.message}
                onRetry={loadExpiring}
              />
            ) : null}

            <DataTable
              columns={expiringColumns}
              rows={expiringDocs}
              rowKey={(row) => row.document_id}
              loading={loadingExpiring}
              emptyTitle="Sin documentos próximos a vencer"
              emptyDescription={`No hay vencimientos programados dentro de los próximos ${horizonDays} días.`}
            />
          </section>
        </div>
      ) : null}

      {/* Modal: Crear / Editar Conductor */}
      <Modal
        open={Boolean(driverModalMode)}
        onClose={() => setDriverModalMode(null)}
        title={driverModalMode === 'create' ? 'Registrar conductor' : 'Editar datos del conductor'}
        subtitle={
          driverModalMode === 'create'
            ? 'El conductor inicia en estado Activo. Luego podrás registrar su licencia.'
            : 'El documento de identidad y el estado operativo no se editan desde este formulario.'
        }
      >
        <form onSubmit={handleSaveDriver} noValidate className="space-y-4">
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
          <div className="flex justify-end gap-2 border-t border-slate-100 pt-3">
            <Button
              variant="secondary"
              onClick={() => setDriverModalMode(null)}
              disabled={savingDriver}
            >
              Cancelar
            </Button>
            <Button type="submit" loading={savingDriver}>
              {savingDriver ? 'Guardando…' : 'Guardar conductor'}
            </Button>
          </div>
        </form>
      </Modal>

      {/* Modal: Alta médica */}
      <Modal
        open={Boolean(medicalTarget)}
        onClose={() => setMedicalTarget(null)}
        title="Registrar alta médica"
        subtitle={medicalTarget ? `Conductor: ${medicalTarget.full_name}` : undefined}
        size="sm"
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
          <div className="flex justify-end gap-2 border-t border-slate-100 pt-3">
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
          </div>
        </div>
      </Modal>

      {/* Modal: Registrar documento */}
      <Modal
        open={docModalOpen}
        onClose={() => setDocModalOpen(false)}
        title="Registrar documento legal"
        subtitle="Vincula SOAT, tecnomecánica, tarjeta de propiedad o licencia al vehículo o conductor correspondiente."
        size="lg"
      >
        <form onSubmit={handleSaveDocument} noValidate className="space-y-4">
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <CustomSelect
              label="Tipo de documento"
              value={docForm.document_type}
              options={DOC_TYPE_OPTIONS}
              onChange={(v) => setDocForm((p) => ({ ...p, document_type: v }))}
              required
            />
            <Input
              label={
                docForm.document_type === 'DRIVER_LICENSE'
                  ? 'Código del conductor'
                  : 'Código del vehículo'
              }
              name="owner_id"
              placeholder="Código registrado en flota…"
              value={docForm.owner_id}
              onChange={(e) => setDocForm((p) => ({ ...p, owner_id: e.target.value }))}
              error={docFormErrors.owner_id}
              required
            />
            <Input
              label="Número de documento / póliza"
              name="document_number"
              placeholder="Ej. AT-1300-0045-2026…"
              value={docForm.document_number}
              onChange={(e) => setDocForm((p) => ({ ...p, document_number: e.target.value }))}
              error={docFormErrors.document_number}
              required
            />
            <Input
              label="Entidad emisora"
              name="issuing_entity"
              placeholder="Ej. Seguros Sura / Secretaría de Movilidad…"
              value={docForm.issuing_entity}
              onChange={(e) => setDocForm((p) => ({ ...p, issuing_entity: e.target.value }))}
              error={docFormErrors.issuing_entity}
              required
            />
            <Input
              label="Fecha de expedición"
              name="issue_date"
              type="date"
              value={docForm.issue_date}
              onChange={(e) => setDocForm((p) => ({ ...p, issue_date: e.target.value }))}
              error={docFormErrors.issue_date}
              required
            />
            {docForm.document_type !== 'PROPERTY_CARD' ? (
              <Input
                label="Fecha de vencimiento"
                name="expiration_date"
                type="date"
                value={docForm.expiration_date}
                onChange={(e) => setDocForm((p) => ({ ...p, expiration_date: e.target.value }))}
                error={docFormErrors.expiration_date}
                required
              />
            ) : null}
          </div>

          {docForm.document_type === 'DRIVER_LICENSE' ? (
            <CustomSelect
              label="Categoría de licencia"
              value={docForm.license_category}
              options={LICENSE_CATEGORIES}
              onChange={(v) => setDocForm((p) => ({ ...p, license_category: v }))}
              error={docFormErrors.license_category}
              required
            />
          ) : null}

          <div className="flex justify-end gap-2 border-t border-slate-100 pt-3">
            <Button variant="secondary" onClick={() => setDocModalOpen(false)} disabled={savingDoc}>
              Cancelar
            </Button>
            <Button type="submit" loading={savingDoc}>
              {savingDoc ? 'Registrando…' : 'Registrar documento'}
            </Button>
          </div>
        </form>
      </Modal>

      {/* Modal: Renovar documento */}
      <Modal
        open={Boolean(renewTarget)}
        onClose={() => setRenewTarget(null)}
        title="Renovar documento"
        subtitle={
          renewTarget
            ? `Reemplazará ${getDocumentTypeLabel(renewTarget.document_type)} (${renewTarget.document_number})`
            : undefined
        }
      >
        <form onSubmit={handleRenewDoc} noValidate className="space-y-4">
          <Input
            label="Nuevo número de documento"
            name="renewNumber"
            value={renewForm.document_number}
            onChange={(e) => setRenewForm((p) => ({ ...p, document_number: e.target.value }))}
            required
          />
          <Input
            label="Entidad emisora"
            name="renewEntity"
            value={renewForm.issuing_entity}
            onChange={(e) => setRenewForm((p) => ({ ...p, issuing_entity: e.target.value }))}
            required
          />
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <Input
              label="Nueva fecha de expedición"
              name="renewIssue"
              type="date"
              value={renewForm.issue_date}
              onChange={(e) => setRenewForm((p) => ({ ...p, issue_date: e.target.value }))}
              required
            />
            <Input
              label="Nueva fecha de vencimiento"
              name="renewExp"
              type="date"
              value={renewForm.expiration_date}
              onChange={(e) => setRenewForm((p) => ({ ...p, expiration_date: e.target.value }))}
              required
            />
          </div>
          {renewTarget?.document_type === 'DRIVER_LICENSE' ? (
            <CustomSelect
              label="Categoría de licencia"
              value={renewForm.license_category}
              options={LICENSE_CATEGORIES}
              onChange={(v) => setRenewForm((p) => ({ ...p, license_category: v }))}
            />
          ) : null}
          <div className="flex justify-end gap-2 border-t border-slate-100 pt-3">
            <Button variant="secondary" onClick={() => setRenewTarget(null)} disabled={renewing}>
              Cancelar
            </Button>
            <Button type="submit" loading={renewing}>
              Confirmar renovación
            </Button>
          </div>
        </form>
      </Modal>

      {/* Modal: Anular documento */}
      <Modal
        open={Boolean(cancelDocTarget)}
        onClose={() => setCancelDocTarget(null)}
        title="Anular documento registrado por error"
        subtitle={cancelDocTarget ? cancelDocTarget.document_number : undefined}
        size="sm"
      >
        <form onSubmit={handleCancelDocument} className="space-y-4">
          <TextArea
            label="Motivo de anulación (10 a 200 caracteres)"
            name="cancelReason"
            minLength={10}
            maxLength={200}
            placeholder="Describe la razón de la anulación lógica…"
            value={cancelReason}
            onChange={(e) => setCancelReason(e.target.value)}
            required
          />
          <div className="flex justify-end gap-2 border-t border-slate-100 pt-3">
            <Button
              variant="secondary"
              onClick={() => setCancelDocTarget(null)}
              disabled={cancellingDoc}
            >
              Cancelar
            </Button>
            <Button type="submit" variant="danger" loading={cancellingDoc}>
              Anular documento
            </Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
