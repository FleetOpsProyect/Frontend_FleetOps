import {
  FiEdit2,
  FiEye,
  FiFileText,
  FiPlus,
  FiRefreshCw,
  FiRotateCcw,
  FiTrash2,
} from 'react-icons/fi';
import { AlertBanner } from '../../../shared/components/AlertBanner';
import { Button } from '../../../shared/components/Button';
import { ConfirmDialog } from '../../../shared/components/ConfirmDialog';
import { CopyableId } from '../../../shared/components/CopyableId';
import { CustomSelect } from '../../../shared/components/CustomSelect';
import { DataTable, type TableColumn } from '../../../shared/components/DataTable';
import { EntityDocumentsPanel } from '../../../shared/components/EntityDocumentsPanel';
import { Input } from '../../../shared/components/Input';
import { LoadingState } from '../../../shared/components/LoadingState';
import { Modal } from '../../../shared/components/Modal';
import { PageHeader } from '../../../shared/components/PageHeader';
import { RowActionMenu, type RowActionItem } from '../../../shared/components/RowActionMenu';
import { StatCard } from '../../../shared/components/StatCard';
import { StatusText } from '../../../shared/components/StatusText';
import { TabNav } from '../../../shared/components/TabNav';
import { TextArea } from '../../../shared/components/TextArea';
import type { Vehicle } from '../../../shared/types/domain';
import {
  formatDateTime,
  formatInteger,
  formatNumber,
  formatShortId,
  getVehicleTypeLabel,
} from '../../../shared/utils/formatters';
import { useVehicles } from '../hooks/useVehicles';
import {
  VEHICLE_STATUS_FILTER_OPTIONS,
  VEHICLE_TYPE_FILTER_OPTIONS,
  VEHICLE_TYPE_OPTIONS,
} from '../utils/vehicleValidation';
import '../styles/vehicles.css';

export function VehiclesView() {
  const {
    canEdit,
    activeTab,
    setActiveTab,
    setAuditVehicleId,
    catalogVehicles,
    selectedAuditVehicle,
    openVehicleDocuments,
    vehicles,
    totals,
    page,
    setPage,
    size,
    total,
    statusFilter,
    setStatusFilter,
    typeFilter,
    setTypeFilter,
    validUntil,
    setValidUntil,
    searchText,
    setSearchText,
    loading,
    loadError,
    loadVehicles,
    resetFilters,
    createOpen,
    setCreateOpen,
    createForm,
    setCreateForm,
    createErrors,
    creating,
    handleCreate,
    editTarget,
    setEditTarget,
    editForm,
    setEditForm,
    editErrors,
    savingEdit,
    openEdit,
    handleSaveEdit,
    detailVehicle,
    setDetailVehicle,
    detailHistory,
    loadingDetail,
    openDetail,
    deleteTarget,
    setDeleteTarget,
    deleting,
    handleConfirmDelete,
  } = useVehicles();

  const columns: TableColumn<Vehicle>[] = [
    {
      key: 'plate',
      header: 'Placa',
      render: (row) => (
        <span className="font-semibold text-slate-900 tabular-nums" translate="no">
          {row.plate}
        </span>
      ),
    },
    {
      key: 'model',
      header: 'Vehículo',
      render: (row) => (
        <div>
          <p className="text-sm font-medium text-slate-800">
            {row.brand} {row.model}
          </p>
          <p className="text-xs text-slate-500">{getVehicleTypeLabel(row.vehicle_type)}</p>
        </div>
      ),
    },
    {
      key: 'year',
      header: 'Año',
      render: (row) => <span className="text-xs text-slate-600 tabular-nums">{row.year}</span>,
    },
    {
      key: 'odometer',
      header: 'Odómetro oficial',
      align: 'right',
      render: (row) => (
        <span className="text-xs font-medium text-slate-800 tabular-nums">
          {formatNumber(row.odometer_km, 'km')}
        </span>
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
        const actions: RowActionItem[] = [
          {
            label: 'Documentos',
            icon: <FiFileText className="h-3.5 w-3.5" />,
            onClick: () => openVehicleDocuments(row),
          },
          {
            label: 'Ver detalle',
            icon: <FiEye className="h-3.5 w-3.5" />,
            onClick: () => openDetail(row),
          },
          ...(canEdit
            ? [
                {
                  label: 'Editar',
                  icon: <FiEdit2 className="h-3.5 w-3.5" />,
                  onClick: () => openEdit(row),
                },
                {
                  label: 'Dar de baja',
                  icon: <FiTrash2 className="h-3.5 w-3.5" />,
                  variant: 'danger' as const,
                  onClick: () => setDeleteTarget(row),
                },
              ]
            : []),
        ];
        return <RowActionMenu actions={actions} ariaLabel={`Acciones para vehículo ${row.plate}`} />;
      },
    },
  ];

  const vehicleSelectOptions = catalogVehicles.map((v) => ({
    value: v.vehicle_id,
    label: `${v.plate} · ${v.brand} ${v.model} (${v.year})`,
    description: v.vehicle_id,
  }));

  return (
    <div>
      <PageHeader
        title="Inventario de vehículos"
        subtitle="Administración de flota, odómetro oficial, historial de estados y auditoría documental por vehículo."
        actions={
          <>
            <Button
              variant="secondary"
              size="sm"
              onClick={loadVehicles}
              icon={<FiRefreshCw className="h-3.5 w-3.5" />}
            >
              Actualizar
            </Button>
            {canEdit ? (
              <Button
                size="sm"
                onClick={() => setCreateOpen(true)}
                icon={<FiPlus className="h-3.5 w-3.5" />}
              >
                Registrar vehículo
              </Button>
            ) : null}
          </>
        }
      />

      <TabNav
        activeTab={activeTab}
        onChange={(id) => setActiveTab(id as 'inventory' | 'documents')}
        tabs={[
          { id: 'inventory', label: 'Inventario de flota', count: totals.fleetTotal },
          { id: 'documents', label: 'Auditoría documental' },
        ]}
      />

      {activeTab === 'inventory' ? (
        <>
          <div className="mb-5 grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
            <StatCard label="Total flota" value={formatInteger(totals.fleetTotal)} />
            <StatCard
              label="Disponibles (activos)"
              value={formatInteger(totals.active)}
              helper={totals.onRoute > 0 ? `${totals.onRoute} en ruta actualmente` : undefined}
              tone="positive"
            />
            <StatCard
              label="En mantenimiento"
              value={formatInteger(totals.maintenance)}
              tone={totals.maintenance > 0 ? 'warning' : 'default'}
            />
            <StatCard
              label="Bloqueados o inactivos"
              value={formatInteger(totals.blocked)}
              tone={totals.blocked > 0 ? 'danger' : 'default'}
            />
          </div>

          <section className="mb-4 rounded-lg border border-slate-200 bg-white p-4">
            <div className="vehicles-filter-bar">
              <Input
                label="Buscar vehículo"
                name="vehicleSearch"
                placeholder="Placa, marca, modelo o código…"
                value={searchText}
                onChange={(e) => setSearchText(e.target.value)}
              />
              <CustomSelect
                label="Tipo"
                value={typeFilter}
                options={VEHICLE_TYPE_FILTER_OPTIONS}
                onChange={setTypeFilter}
              />
              <CustomSelect
                label="Estado"
                value={statusFilter}
                options={VEHICLE_STATUS_FILTER_OPTIONS}
                onChange={setStatusFilter}
              />
              <Input
                label="Documentos vigentes hasta"
                name="validUntil"
                type="date"
                value={validUntil}
                onChange={(e) => setValidUntil(e.target.value)}
              />
              <Button
                variant="secondary"
                onClick={resetFilters}
                icon={<FiRotateCcw className="h-3.5 w-3.5" />}
              >
                Limpiar
              </Button>
            </div>
          </section>

          {loadError ? (
            <AlertBanner
              variant="error"
              title="No fue posible cargar los vehículos"
              message={loadError.message}
              onRetry={loadVehicles}
              className="mb-4"
            />
          ) : null}

          <DataTable
            columns={columns}
            rows={vehicles}
            rowKey={(row) => row.vehicle_id}
            loading={loading}
            page={validUntil ? undefined : page}
            size={validUntil ? undefined : size}
            total={validUntil ? undefined : total}
            onPageChange={setPage}
            emptyTitle="Sin vehículos que coincidan con los filtros"
            emptyDescription="Limpia los filtros activos o registra una nueva unidad en el inventario."
          />
        </>
      ) : (
        <div className="space-y-4">
          <section className="rounded-lg border border-slate-200 bg-white p-4">
            <div className="grid grid-cols-1 gap-3 md:grid-cols-12 md:items-end">
              <div className="md:col-span-7">
                <CustomSelect
                  label="Seleccionar vehículo para auditar y gestionar documentos"
                  value={selectedAuditVehicle?.vehicle_id ?? ''}
                  options={
                    vehicleSelectOptions.length > 0
                      ? vehicleSelectOptions
                      : [{ value: '', label: 'Sin vehículos disponibles' }]
                  }
                  onChange={setAuditVehicleId}
                  searchable
                  searchPlaceholder="Buscar por placa, marca, modelo o código…"
                />
              </div>
              {selectedAuditVehicle ? (
                <div className="flex items-center justify-between gap-3 rounded-md border border-slate-100 bg-slate-50 px-3.5 py-2 text-xs md:col-span-5">
                  <div className="min-w-0">
                    <p className="truncate font-medium text-slate-900">
                      {getVehicleTypeLabel(selectedAuditVehicle.vehicle_type)}
                    </p>
                    <p className="truncate text-[11px] text-slate-500 tabular-nums">
                      Odómetro: {formatNumber(selectedAuditVehicle.odometer_km, 'km')}
                    </p>
                  </div>
                  <StatusText status={selectedAuditVehicle.status} />
                </div>
              ) : null}
            </div>
          </section>

          {selectedAuditVehicle ? (
            <EntityDocumentsPanel
              ownerType="VEHICLE"
              ownerId={selectedAuditVehicle.vehicle_id}
              ownerLabel={`${selectedAuditVehicle.plate} · ${selectedAuditVehicle.brand} ${selectedAuditVehicle.model} (${selectedAuditVehicle.year})`}
              canEdit={canEdit}
              onDocumentsChanged={loadVehicles}
            />
          ) : (
            <AlertBanner
              variant="info"
              message="Registra un vehículo primero para gestionar su SOAT, tecnomecánica y tarjeta de propiedad."
            />
          )}
        </div>
      )}

      {/* Modal: Registrar vehículo */}
      <Modal
        open={createOpen}
        onClose={() => setCreateOpen(false)}
        title="Registrar vehículo"
        subtitle="El vehículo se creará en estado Activo y la placa se normalizará sin espacios ni guiones."
        size="lg"
        footer={
          <>
            <Button variant="secondary" onClick={() => setCreateOpen(false)} disabled={creating}>
              Cancelar
            </Button>
            <Button type="submit" form="create-vehicle-form" loading={creating}>
              {creating ? 'Guardando…' : 'Registrar vehículo'}
            </Button>
          </>
        }
      >
        <form id="create-vehicle-form" onSubmit={handleCreate} noValidate className="space-y-4">
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <Input
              label="Placa"
              name="plate"
              maxLength={8}
              placeholder="Ej. ABC123…"
              value={createForm.plate}
              onChange={(e) => setCreateForm((p) => ({ ...p, plate: e.target.value }))}
              error={createErrors.plate}
              required
            />
            <CustomSelect
              label="Tipo de vehículo"
              value={createForm.vehicle_type}
              options={VEHICLE_TYPE_OPTIONS}
              onChange={(v) => setCreateForm((p) => ({ ...p, vehicle_type: v }))}
              error={createErrors.vehicle_type}
              required
            />
            <Input
              label="Marca"
              name="brand"
              placeholder="Ej. Toyota…"
              value={createForm.brand}
              onChange={(e) => setCreateForm((p) => ({ ...p, brand: e.target.value }))}
              error={createErrors.brand}
              required
            />
            <Input
              label="Modelo"
              name="model"
              placeholder="Ej. Hilux…"
              value={createForm.model}
              onChange={(e) => setCreateForm((p) => ({ ...p, model: e.target.value }))}
              error={createErrors.model}
              required
            />
            <Input
              label="Año"
              name="year"
              type="number"
              value={createForm.year}
              onChange={(e) => setCreateForm((p) => ({ ...p, year: e.target.value }))}
              error={createErrors.year}
              required
            />
            <Input
              label="Odómetro inicial (km)"
              name="odometer_km"
              type="number"
              step="0.1"
              min="0"
              value={createForm.odometer_km}
              onChange={(e) => setCreateForm((p) => ({ ...p, odometer_km: e.target.value }))}
              error={createErrors.odometer_km}
              required
            />
          </div>

          <Input
            label="Color (opcional)"
            name="color"
            placeholder="Ej. Blanco…"
            value={createForm.color}
            onChange={(e) => setCreateForm((p) => ({ ...p, color: e.target.value }))}
            error={createErrors.color}
          />

          <TextArea
            label="Observaciones (opcional)"
            name="notes"
            placeholder="Sede operativa o comentarios iniciales…"
            value={createForm.notes}
            onChange={(e) => setCreateForm((p) => ({ ...p, notes: e.target.value }))}
            error={createErrors.notes}
          />
        </form>
      </Modal>

      {/* Modal: Editar vehículo */}
      <Modal
        open={Boolean(editTarget)}
        onClose={() => setEditTarget(null)}
        title={editTarget ? `Editar vehículo ${editTarget.plate}` : 'Editar vehículo'}
        subtitle="La placa, el tipo, el odómetro y el estado son gestionados automáticamente por el sistema."
        footer={
          <>
            <Button variant="secondary" onClick={() => setEditTarget(null)} disabled={savingEdit}>
              Cancelar
            </Button>
            <Button type="submit" form="edit-vehicle-form" loading={savingEdit}>
              {savingEdit ? 'Guardando…' : 'Guardar cambios'}
            </Button>
          </>
        }
      >
        <form id="edit-vehicle-form" onSubmit={handleSaveEdit} noValidate className="space-y-4">
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <Input
              label="Marca"
              name="editBrand"
              value={editForm.brand}
              onChange={(e) => setEditForm((p) => ({ ...p, brand: e.target.value }))}
              error={editErrors.brand}
              required
            />
            <Input
              label="Modelo"
              name="editModel"
              value={editForm.model}
              onChange={(e) => setEditForm((p) => ({ ...p, model: e.target.value }))}
              error={editErrors.model}
              required
            />
            <Input
              label="Año"
              name="editYear"
              type="number"
              value={editForm.year}
              onChange={(e) => setEditForm((p) => ({ ...p, year: e.target.value }))}
              error={editErrors.year}
              required
            />
            <Input
              label="Color"
              name="editColor"
              value={editForm.color}
              onChange={(e) => setEditForm((p) => ({ ...p, color: e.target.value }))}
              error={editErrors.color}
            />
          </div>

          <TextArea
            label="Observaciones"
            name="editNotes"
            value={editForm.notes}
            onChange={(e) => setEditForm((p) => ({ ...p, notes: e.target.value }))}
            error={editErrors.notes}
          />
        </form>
      </Modal>

      {/* Modal: Detalle e historial */}
      <Modal
        open={Boolean(detailVehicle)}
        onClose={() => setDetailVehicle(null)}
        title={detailVehicle ? `Vehículo ${detailVehicle.plate}` : 'Detalle'}
        subtitle={detailVehicle ? `ID: ${detailVehicle.vehicle_id}` : undefined}
        size="lg"
      >
        {detailVehicle ? (
          <div className="space-y-5">
            <dl className="grid grid-cols-1 gap-3 rounded-md border border-slate-100 bg-slate-50 p-4 text-xs sm:grid-cols-2">
              <div className="sm:col-span-2">
                <dt className="text-slate-500">Código del vehículo</dt>
                <dd className="mt-1">
                  <CopyableId value={detailVehicle.vehicle_id} />
                </dd>
              </div>
              <div>
                <dt className="text-slate-500">Marca y modelo</dt>
                <dd className="mt-0.5 font-medium text-slate-900">
                  {detailVehicle.brand} {detailVehicle.model} ({detailVehicle.year})
                </dd>
              </div>
              <div>
                <dt className="text-slate-500">Tipo</dt>
                <dd className="mt-0.5 font-medium text-slate-900">
                  {getVehicleTypeLabel(detailVehicle.vehicle_type)}
                </dd>
              </div>
              <div>
                <dt className="text-slate-500">Estado actual</dt>
                <dd className="mt-0.5">
                  <StatusText status={detailVehicle.status} />
                </dd>
              </div>
              <div>
                <dt className="text-slate-500">Odómetro oficial</dt>
                <dd className="mt-0.5 font-medium text-slate-900 tabular-nums">
                  {formatNumber(detailVehicle.odometer_km, 'km')}
                </dd>
              </div>
              <div>
                <dt className="text-slate-500">Color</dt>
                <dd className="mt-0.5 font-medium text-slate-900">{detailVehicle.color || '—'}</dd>
              </div>
              <div>
                <dt className="text-slate-500">Bloqueos activos</dt>
                <dd className="mt-0.5 font-medium text-slate-900">
                  {detailVehicle.active_blocks && detailVehicle.active_blocks.length > 0 ? (
                    <ul className="space-y-1">
                      {detailVehicle.active_blocks.map((block, idx) => {
                        if (typeof block === 'string') {
                          return <li key={idx}>{block}</li>;
                        }
                        const typeKey = (block.type ?? '').toUpperCase();
                        const typeLabel =
                          typeKey === 'INCIDENT'
                            ? 'Incidente grave'
                            : typeKey === 'MAINTENANCE'
                              ? 'Mantenimiento'
                              : typeKey === 'DOCUMENT' || typeKey === 'EXPIRED_DOCUMENT'
                                ? 'Documentación vencida'
                                : block.type || block.reason || 'Bloqueo operativo';
                        return (
                          <li key={block.block_key ?? idx} className="text-xs">
                            <span className="font-medium text-slate-900">{typeLabel}</span>
                            {block.source_id ? (
                              <span
                                className="ml-1.5 font-mono text-[11px] font-normal text-slate-500"
                                title={block.source_id}
                              >
                                ({formatShortId(block.source_id)})
                              </span>
                            ) : null}
                          </li>
                        );
                      })}
                    </ul>
                  ) : (
                    'Ninguno'
                  )}
                </dd>
              </div>
            </dl>

            {detailVehicle.notes ? (
              <div className="text-xs text-slate-600">
                <p className="font-medium text-slate-800">Observaciones</p>
                <p className="mt-1">{detailVehicle.notes}</p>
              </div>
            ) : null}

            <div>
              <h3 className="mb-2 text-xs font-semibold text-slate-900">
                Historial de cambios de estado
              </h3>
              {loadingDetail ? (
                <LoadingState variant="spinner" label="Consultando historial…" />
              ) : detailHistory.length === 0 ? (
                <p className="text-xs text-slate-500">
                  Sin transiciones registradas para este vehículo.
                </p>
              ) : (
                <ul className="divide-y divide-slate-100 rounded-md border border-slate-200">
                  {detailHistory.map((item, idx) => (
                    <li key={item.id ?? idx} className="flex flex-wrap items-center justify-between gap-2 px-3 py-2.5 text-xs">
                      <div>
                        <p className="font-medium text-slate-800">
                          {item.previous_status ? `${item.previous_status} → ` : ''}
                          {item.new_status ?? item.status ?? 'Cambio registrado'}
                        </p>
                        <p className="text-slate-500">{item.reason ?? item.cause ?? 'Evento operativo'}</p>
                      </div>
                      <span className="text-slate-500 tabular-nums">
                        {formatDateTime(item.created_at ?? item.changed_at)}
                      </span>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          </div>
        ) : null}
      </Modal>

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        onConfirm={handleConfirmDelete}
        loading={deleting}
        title="Dar de baja vehículo"
        message={
          deleteTarget
            ? `El vehículo ${deleteTarget.plate} se dará de baja del inventario activo y su placa quedará disponible si no tiene asignaciones activas. ¿Confirmas esta acción?`
            : ''
        }
        confirmLabel="Confirmar baja"
      />
    </div>
  );
}
