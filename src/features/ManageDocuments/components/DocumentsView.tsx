import { Link } from 'react-router-dom';
import {
  FiArrowUpRight,
  FiEdit2,
  FiFilePlus,
  FiRefreshCw,
  FiRepeat,
  FiSearch,
  FiXCircle,
} from 'react-icons/fi';
import { AlertBanner } from '../../../shared/components/AlertBanner';
import { Button } from '../../../shared/components/Button';
import { CustomSelect } from '../../../shared/components/CustomSelect';
import { DataTable, type TableColumn } from '../../../shared/components/DataTable';
import { Input } from '../../../shared/components/Input';
import { Modal } from '../../../shared/components/Modal';
import { PageHeader } from '../../../shared/components/PageHeader';
import { RowActionMenu, type RowActionItem } from '../../../shared/components/RowActionMenu';
import { StatusText } from '../../../shared/components/StatusText';
import { TabNav } from '../../../shared/components/TabNav';
import { TextArea } from '../../../shared/components/TextArea';
import type {
  DocumentOwnerType,
  ExpiringDocumentItem,
  FleetDocument,
} from '../../../shared/types/domain';
import {
  formatDate,
  formatShortId,
  getDocumentTypeLabel,
} from '../../../shared/utils/formatters';
import { useDocuments, type DocumentsTab } from '../hooks/useDocuments';
import {
  DOC_STATUS_FILTER_OPTIONS,
  DOC_TYPE_FILTER_OPTIONS,
  DOC_TYPE_OPTIONS,
  HORIZON_OPTIONS,
  LICENSE_CATEGORIES,
  OWNER_TYPE_OPTIONS,
} from '../utils/documentsValidation';
import '../styles/documents.css';

export function DocumentsView() {
  const {
    canEdit,
    activeTab,
    setActiveTab,
    vehiclesCatalog,
    driversCatalog,
    documents,
    docsPage,
    setDocsPage,
    docsTotal,
    docSearch,
    setDocSearch,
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
    editTarget,
    setEditTarget,
    editForm,
    setEditForm,
    editErrors,
    savingEdit,
    openEditDoc,
    handleSaveEdit,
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
  } = useDocuments();

  const resolveOwnerDisplay = (ownerType: string, ownerId: string) => {
    if (ownerType === 'DRIVER') {
      const drv = driversCatalog.find((d) => d.id === ownerId);
      if (drv) return drv.full_name;
    } else {
      const veh = vehiclesCatalog.find((v) => v.vehicle_id === ownerId);
      if (veh) return `${veh.plate} · ${veh.brand} ${veh.model}`;
    }
    return formatShortId(ownerId);
  };

  const vehicleSelectOptions = [
    { value: '', label: 'Selecciona un vehículo…' },
    ...vehiclesCatalog.map((v) => ({
      value: v.vehicle_id,
      label: `${v.plate} · ${v.brand} ${v.model} (${v.year})`,
      description: v.vehicle_id,
    })),
  ];

  const driverSelectOptions = [
    { value: '', label: 'Selecciona un conductor…' },
    ...driversCatalog.map((d) => ({
      value: d.id,
      label: `${d.full_name} (${d.document_number})`,
      description: d.id,
    })),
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
      render: (row) => {
        const isDriver = row.owner_type === 'DRIVER';
        const targetUrl = isDriver
          ? `/conductores?driverId=${encodeURIComponent(row.owner_id)}`
          : `/vehiculos?vehicleId=${encodeURIComponent(row.owner_id)}`;
        return (
          <Link
            to={targetUrl}
            onClick={(e) => e.stopPropagation()}
            title={`Ir a ${isDriver ? 'conductor' : 'vehículo'}`}
            className="group inline-flex flex-col text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-600 rounded"
          >
            <span className="inline-flex items-center gap-1 text-xs font-medium text-slate-800 transition-colors group-hover:text-[#15803D]">
              <span>{resolveOwnerDisplay(row.owner_type, row.owner_id)}</span>
              <FiArrowUpRight
                className="h-3 w-3 shrink-0 text-slate-400 transition-colors group-hover:text-[#15803D]"
                aria-hidden="true"
              />
            </span>
            <span className="text-[11px] text-slate-400">
              {isDriver ? 'Conductor' : 'Vehículo'}
            </span>
          </Link>
        );
      },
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
        const actions: RowActionItem[] = [
          {
            label: 'Editar',
            icon: <FiEdit2 className="h-3.5 w-3.5" />,
            onClick: () => openEditDoc(row),
          },
          ...(row.document_type !== 'PROPERTY_CARD'
            ? [
                {
                  label: 'Renovar',
                  icon: <FiRepeat className="h-3.5 w-3.5" />,
                  onClick: () => openRenewDoc(row),
                },
              ]
            : []),
          {
            label: 'Anular',
            icon: <FiXCircle className="h-3.5 w-3.5" />,
            variant: 'danger',
            onClick: () => setCancelDocTarget(row),
          },
        ];
        return <RowActionMenu actions={actions} ariaLabel={`Acciones para ${row.document_number}`} />;
      },
    },
  ];

  const expiringColumns: TableColumn<ExpiringDocumentItem>[] = [
    {
      key: 'owner',
      header: 'Vehículo / Conductor',
      render: (row) => {
        const isDriver = row.owner_type === 'DRIVER';
        const targetUrl = isDriver
          ? `/conductores?driverId=${encodeURIComponent(row.owner_id)}`
          : `/vehiculos?vehicleId=${encodeURIComponent(row.owner_id)}`;
        return (
          <Link
            to={targetUrl}
            onClick={(e) => e.stopPropagation()}
            className="group inline-flex items-center gap-1 text-sm font-medium text-slate-900 transition-colors hover:text-[#15803D]"
          >
            <span>
              {row.license_plate ||
                row.full_name ||
                resolveOwnerDisplay(row.owner_type, row.owner_id)}
            </span>
            <FiArrowUpRight
              className="h-3.5 w-3.5 shrink-0 text-slate-400 transition-colors group-hover:text-[#15803D]"
              aria-hidden="true"
            />
          </Link>
        );
      },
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
        <span className="text-xs text-slate-700 tabular-nums">
          {formatDate(row.expiration_date)}
        </span>
      ),
    },
    {
      key: 'days',
      header: 'Días restantes',
      align: 'right',
      render: (row) => (
        <span className="text-xs font-medium text-slate-700 tabular-nums">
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
        title="Documentación legal"
        subtitle="Control general de SOAT, revisión tecnomecánica, tarjetas de propiedad, licencias y vencimientos."
        actions={
          canEdit ? (
            <Button
              size="sm"
              onClick={() => setDocModalOpen(true)}
              icon={<FiFilePlus className="h-3.5 w-3.5" />}
            >
              Registrar documento
            </Button>
          ) : null
        }
      />

      <TabNav
        activeTab={activeTab}
        onChange={(id) => setActiveTab(id as DocumentsTab)}
        tabs={[
          { id: 'documents', label: 'Documentos', count: docsTotal || undefined },
          { id: 'compliance', label: 'Por vencer y cumplimiento' },
        ]}
      />

      {activeTab === 'documents' ? (
        <div className="space-y-4">
          <div className="grid grid-cols-1 gap-3 rounded-lg border border-slate-200 bg-white p-4 sm:grid-cols-2 lg:grid-cols-5 lg:items-end">
            <Input
              label="Buscar documento"
              name="docSearch"
              placeholder="Póliza, entidad, placa o nombre…"
              value={docSearch}
              onChange={(e) => setDocSearch(e.target.value)}
            />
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
      ) : (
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
                <CustomSelect
                  label={complianceOwnerType === 'VEHICLE' ? 'Vehículo' : 'Conductor'}
                  value={complianceOwnerId}
                  options={
                    complianceOwnerType === 'VEHICLE' ? vehicleSelectOptions : driverSelectOptions
                  }
                  onChange={setComplianceOwnerId}
                  searchable
                  searchPlaceholder={
                    complianceOwnerType === 'VEHICLE'
                      ? 'Buscar por placa, marca o código…'
                      : 'Buscar por nombre, documento o código…'
                  }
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
                <div className="flex flex-wrap items-center justify-between gap-2">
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
      )}

      {/* Modal: Registrar documento */}
      <Modal
        open={docModalOpen}
        onClose={() => setDocModalOpen(false)}
        title="Registrar documento legal"
        subtitle="Vincula SOAT, tecnomecánica, tarjeta de propiedad o licencia al vehículo o conductor."
        size="lg"
        footer={
          <>
            <Button variant="secondary" onClick={() => setDocModalOpen(false)} disabled={savingDoc}>
              Cancelar
            </Button>
            <Button type="submit" form="save-document-form" loading={savingDoc}>
              {savingDoc ? 'Registrando…' : 'Registrar documento'}
            </Button>
          </>
        }
      >
        <form id="save-document-form" onSubmit={handleSaveDocument} noValidate className="space-y-4">
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <CustomSelect
              label="Tipo de documento"
              value={docForm.document_type}
              options={DOC_TYPE_OPTIONS}
              onChange={(v) => setDocForm((p) => ({ ...p, document_type: v, owner_id: '' }))}
              required
            />
            <CustomSelect
              label={
                docForm.document_type === 'DRIVER_LICENSE'
                  ? 'Conductor'
                  : 'Vehículo'
              }
              value={docForm.owner_id}
              options={
                docForm.document_type === 'DRIVER_LICENSE'
                  ? driverSelectOptions
                  : vehicleSelectOptions
              }
              onChange={(v) => setDocForm((p) => ({ ...p, owner_id: v }))}
              searchable
              searchPlaceholder={
                docForm.document_type === 'DRIVER_LICENSE'
                  ? 'Buscar por nombre, documento o código…'
                  : 'Buscar por placa, marca o código…'
              }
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
        </form>
      </Modal>

      {/* Modal: Editar documento */}
      <Modal
        open={Boolean(editTarget)}
        onClose={() => setEditTarget(null)}
        title={
          editTarget ? `Editar ${getDocumentTypeLabel(editTarget.document_type)}` : 'Editar documento'
        }
        subtitle={
          editTarget ? resolveOwnerDisplay(editTarget.owner_type, editTarget.owner_id) : undefined
        }
        footer={
          <>
            <Button variant="secondary" onClick={() => setEditTarget(null)} disabled={savingEdit}>
              Cancelar
            </Button>
            <Button type="submit" form="edit-document-form" loading={savingEdit}>
              Guardar cambios
            </Button>
          </>
        }
      >
        <form id="edit-document-form" onSubmit={handleSaveEdit} noValidate className="space-y-4">
          <Input
            label="Número de documento / póliza"
            name="editDocNumber"
            value={editForm.document_number}
            onChange={(e) => setEditForm((p) => ({ ...p, document_number: e.target.value }))}
            error={editErrors.document_number}
            required
          />
          <Input
            label="Entidad emisora"
            name="editDocIssuer"
            value={editForm.issuing_entity}
            onChange={(e) => setEditForm((p) => ({ ...p, issuing_entity: e.target.value }))}
            error={editErrors.issuing_entity}
            required
          />
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <Input
              label="Fecha de expedición"
              name="editDocIssueDate"
              type="date"
              value={editForm.issue_date}
              onChange={(e) => setEditForm((p) => ({ ...p, issue_date: e.target.value }))}
              error={editErrors.issue_date}
              required
            />
            {editTarget?.document_type !== 'PROPERTY_CARD' ? (
              <Input
                label="Fecha de vencimiento"
                name="editDocExpDate"
                type="date"
                value={editForm.expiration_date}
                onChange={(e) => setEditForm((p) => ({ ...p, expiration_date: e.target.value }))}
                error={editErrors.expiration_date}
                required
              />
            ) : null}
          </div>
          {editTarget?.document_type === 'DRIVER_LICENSE' ? (
            <CustomSelect
              label="Categoría de licencia"
              value={editForm.license_category}
              options={LICENSE_CATEGORIES}
              onChange={(v) => setEditForm((p) => ({ ...p, license_category: v }))}
            />
          ) : null}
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
        footer={
          <>
            <Button variant="secondary" onClick={() => setRenewTarget(null)} disabled={renewing}>
              Cancelar
            </Button>
            <Button type="submit" form="renew-document-form" loading={renewing}>
              Confirmar renovación
            </Button>
          </>
        }
      >
        <form id="renew-document-form" onSubmit={handleRenewDoc} noValidate className="space-y-4">
          <Input
            label="Nuevo número de documento"
            name="renewNumber"
            value={renewForm.document_number}
            onChange={(e) => setRenewForm((p) => ({ ...p, document_number: e.target.value }))}
            required
          />
          <Input
            label="Entidad emisora"
            name="renewIssuer"
            value={renewForm.issuing_entity}
            onChange={(e) => setRenewForm((p) => ({ ...p, issuing_entity: e.target.value }))}
            required
          />
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <Input
              label="Nueva fecha de expedición"
              name="renewIssueDate"
              type="date"
              value={renewForm.issue_date}
              onChange={(e) => setRenewForm((p) => ({ ...p, issue_date: e.target.value }))}
              required
            />
            <Input
              label="Nueva fecha de vencimiento"
              name="renewExpDate"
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
        </form>
      </Modal>

      {/* Modal: Anular documento */}
      <Modal
        open={Boolean(cancelDocTarget)}
        onClose={() => setCancelDocTarget(null)}
        title="Anular documento"
        subtitle={
          cancelDocTarget
            ? `${getDocumentTypeLabel(cancelDocTarget.document_type)} · ${cancelDocTarget.document_number}`
            : undefined
        }
        size="sm"
        footer={
          <>
            <Button
              variant="secondary"
              onClick={() => setCancelDocTarget(null)}
              disabled={cancellingDoc}
            >
              Cancelar
            </Button>
            <Button
              type="submit"
              form="cancel-document-form"
              variant="danger"
              loading={cancellingDoc}
            >
              Confirmar anulación
            </Button>
          </>
        }
      >
        <form id="cancel-document-form" onSubmit={handleCancelDocument} className="space-y-4">
          <p className="text-xs leading-relaxed text-slate-600">
            El documento quedará inactivo en el historial de auditoría. Si era obligatorio, la
            entidad asociada puede pasar a estado inactivo hasta registrar uno vigente.
          </p>
          <TextArea
            label="Motivo de anulación (mínimo 10 caracteres)"
            name="cancelReason"
            value={cancelReason}
            onChange={(e) => setCancelReason(e.target.value)}
            placeholder="Ej. Póliza reemplazada por error de digitación en vigencia…"
            required
          />
        </form>
      </Modal>
    </div>
  );
}
