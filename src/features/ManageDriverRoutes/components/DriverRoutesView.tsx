import { Link } from 'react-router-dom';
import {
  FiAlertTriangle,
  FiCheckCircle,
  FiNavigation,
  FiPlay,
  FiRefreshCw,
  FiSearch,
} from 'react-icons/fi';
import { AlertBanner } from '../../../shared/components/AlertBanner';
import { Button } from '../../../shared/components/Button';
import { CustomSelect } from '../../../shared/components/CustomSelect';
import { DataTable, type TableColumn } from '../../../shared/components/DataTable';
import { EmptyState } from '../../../shared/components/EmptyState';
import { Input } from '../../../shared/components/Input';
import { LoadingState } from '../../../shared/components/LoadingState';
import { MapPicker } from '../../../shared/components/MapPicker';
import { Modal } from '../../../shared/components/Modal';
import { PageHeader } from '../../../shared/components/PageHeader';
import { RouteMapPreview } from '../../../shared/components/RouteMapPreview';
import { StatCard } from '../../../shared/components/StatCard';
import { StatusText } from '../../../shared/components/StatusText';
import { TabNav } from '../../../shared/components/TabNav';
import type { Assignment, RouteRecord } from '../../../shared/types/domain';
import {
  formatDate,
  formatDateTime,
  formatDuration,
  formatNumber,
  formatShortId,
  getVehicleTypeLabel,
} from '../../../shared/utils/formatters';
import { useDriverRoutes, type DriverRoutesTab } from '../hooks/useDriverRoutes';
import { extractCoords } from '../utils/driverRoutesUtils';
import '../styles/driverRoutes.css';

const HISTORY_STATUS_OPTIONS = [
  { value: 'ALL', label: 'Todos los estados' },
  { value: 'EN_CURSO', label: 'En curso' },
  { value: 'FINALIZADA', label: 'Finalizada' },
  { value: 'INTERRUMPIDA', label: 'Interrumpida' },
];

export function DriverRoutesView() {
  const {
    session,
    activeTab,
    setActiveTab,
    routes,
    closedRoutes,
    activeRoute,
    assignments,
    pendingAssignments,
    profile,
    loading,
    routesError,
    assignmentsError,
    profileError,
    destLat,
    setDestLat,
    destLon,
    setDestLon,
    closeErrors,
    closingRoute,
    manualAssignmentId,
    setManualAssignmentId,
    startingId,
    historyStatusFilter,
    setHistoryStatusFilter,
    lookupQuery,
    setLookupQuery,
    selectedRoute,
    setSelectedRoute,
    loadingDetail,
    refreshAll,
    handleStartRoute,
    handleCloseRoute,
    handleInspectRoute,
    handleLookupByAssignment,
    handleLookupByRouteId,
  } = useDriverRoutes();

  const activeCoords = extractCoords(activeRoute);
  const selectedCoords = extractCoords(selectedRoute);

  const assignmentColumns: TableColumn<Assignment>[] = [
    {
      key: 'id',
      header: 'Asignación',
      render: (row) => (
        <span className="font-medium text-slate-900 tabular-nums" title={row.id}>
          {formatShortId(row.id)}
        </span>
      ),
    },
    {
      key: 'vehicle',
      header: 'Vehículo',
      render: (row) => (
        <div>
          <p className="text-sm text-slate-800">{getVehicleTypeLabel(row.vehicle_type)}</p>
          <p className="text-xs text-slate-500 tabular-nums">
            {row.vehicle_id ? formatShortId(row.vehicle_id) : 'Sin asignar'}
          </p>
        </div>
      ),
    },
    {
      key: 'dates',
      header: 'Vigencia',
      render: (row) => (
        <span className="text-xs text-slate-600 tabular-nums">
          {formatDate(row.start_date)} — {formatDate(row.end_date)}
        </span>
      ),
    },
    {
      key: 'status',
      header: 'Estado',
      render: (row) => <StatusText status={row.status} />,
    },
    {
      key: 'action',
      header: 'Acción',
      align: 'right',
      render: (row) => {
        const st = row.status.toUpperCase();
        if (st === 'PENDIENTE') {
          return (
            <Button
              size="sm"
              loading={startingId === row.id}
              onClick={() => handleStartRoute(row.id)}
              icon={<FiPlay className="h-3 w-3" />}
            >
              Iniciar ruta
            </Button>
          );
        }
        if (st === 'EN_CURSO') {
          return (
            <Button size="sm" variant="secondary" onClick={() => setActiveTab('active')}>
              Ver ruta activa
            </Button>
          );
        }
        return (
          <Button
            size="sm"
            variant="ghost"
            onClick={() => {
              setLookupQuery(row.id);
              setActiveTab('history');
            }}
          >
            Consultar
          </Button>
        );
      },
    },
  ];

  const routeColumns: TableColumn<RouteRecord>[] = [
    {
      key: 'id',
      header: 'Ruta',
      render: (row) => (
        <span className="font-medium text-slate-900 tabular-nums" title={row.id}>
          {formatShortId(row.id)}
        </span>
      ),
    },
    {
      key: 'asignacion',
      header: 'Asignación',
      render: (row) => (
        <span className="text-xs text-slate-600 tabular-nums" title={row.asignacion_id}>
          {formatShortId(row.asignacion_id)}
        </span>
      ),
    },
    {
      key: 'vehiculo',
      header: 'Vehículo',
      render: (row) => (
        <span className="text-xs text-slate-600 tabular-nums" title={row.vehiculo_id}>
          {formatShortId(row.vehiculo_id)}
        </span>
      ),
    },
    {
      key: 'inicio',
      header: 'Inicio',
      render: (row) => (
        <span className="text-xs text-slate-600 tabular-nums">{formatDateTime(row.hora_inicio)}</span>
      ),
    },
    {
      key: 'distancia',
      header: 'Distancia',
      align: 'right',
      render: (row) => (
        <span className="text-xs font-medium text-slate-800 tabular-nums">
          {formatNumber(row.distancia_recorrida_km, 'km')}
        </span>
      ),
    },
    {
      key: 'estado',
      header: 'Estado',
      render: (row) => <StatusText status={row.estado} />,
    },
    {
      key: 'detalle',
      header: 'Detalle',
      align: 'right',
      render: (row) => (
        <Button size="sm" variant="secondary" onClick={() => handleInspectRoute(row.id)}>
          Ver detalle
        </Button>
      ),
    },
  ];

  return (
    <div>
      <PageHeader
        title="Operación de rutas del conductor"
        subtitle="Inicia recorridos desde tus asignaciones, finaliza tus viajes y consulta tu historial propio."
        actions={
          <Button
            variant="secondary"
            size="sm"
            onClick={refreshAll}
            icon={<FiRefreshCw className="h-3.5 w-3.5" />}
          >
            Actualizar
          </Button>
        }
      />

      {!session?.driverId ? (
        <AlertBanner
          variant="warning"
          title="Cuenta sin identificador de conductor vinculado"
          message="Tu token de Cognito no incluye el atributo custom:driver_id. El servicio de telemetría puede restringir la consulta de rutas propias hasta que se asocie tu perfil."
          className="mb-4"
        />
      ) : null}

      <div className="mb-5 grid grid-cols-1 gap-3 sm:grid-cols-3">
        <StatCard
          label="Estado de ruta actual"
          value={activeRoute ? 'En curso' : 'Sin ruta activa'}
          helper={activeRoute ? `Asignación ${formatShortId(activeRoute.asignacion_id)}` : 'Disponible para iniciar'}
          tone={activeRoute ? 'positive' : 'default'}
        />
        <StatCard
          label="Asignaciones pendientes"
          value={pendingAssignments.length}
          helper="Listas para iniciar recorrido"
          tone={pendingAssignments.length > 0 ? 'warning' : 'default'}
        />
        <StatCard
          label="Rutas registradas"
          value={routes.length}
          helper="Historial propio de recorridos"
        />
      </div>

      <TabNav
        activeTab={activeTab}
        onChange={(id) => setActiveTab(id as DriverRoutesTab)}
        tabs={[
          { id: 'active', label: 'Ruta actual' },
          { id: 'assignments', label: 'Mis asignaciones', count: assignments.length },
          { id: 'history', label: 'Historial de rutas', count: routes.length },
          { id: 'profile', label: 'Mi perfil operativo' },
        ]}
      />

      {activeTab === 'active' ? (
        loading ? (
          <LoadingState variant="spinner" label="Consultando ruta en curso…" />
        ) : routesError ? (
          <AlertBanner
            variant="error"
            title="No se pudo consultar la ruta actual"
            message={routesError.message}
            onRetry={refreshAll}
          />
        ) : !activeRoute ? (
          <EmptyState
            title="No tienes una ruta en curso"
            description="Dirígete a Mis asignaciones para iniciar un recorrido pendiente o ingresa un identificador de asignación."
            icon={<FiNavigation className="h-6 w-6" />}
            action={
              <Button onClick={() => setActiveTab('assignments')}>Ir a mis asignaciones</Button>
            }
          />
        ) : (
          <div className="driver-active-grid">
            <section className="space-y-4 rounded-lg border border-slate-200 bg-white p-5">
              <div className="flex items-center justify-between border-b border-slate-100 pb-3">
                <div>
                  <h2 className="text-sm font-semibold text-slate-900">Recorrido activo</h2>
                  <p className="text-xs text-slate-500 tabular-nums">Ruta {activeRoute.id}</p>
                </div>
                <StatusText status={activeRoute.estado} />
              </div>

              <dl className="grid grid-cols-1 gap-3 text-xs sm:grid-cols-2">
                <div>
                  <dt className="text-slate-500">Asignación</dt>
                  <dd className="mt-0.5 font-medium text-slate-900 tabular-nums break-all">
                    {activeRoute.asignacion_id}
                  </dd>
                </div>
                <div>
                  <dt className="text-slate-500">Vehículo</dt>
                  <dd className="mt-0.5 font-medium text-slate-900 tabular-nums break-all">
                    {activeRoute.vehiculo_id}
                  </dd>
                </div>
                <div>
                  <dt className="text-slate-500">Hora de inicio</dt>
                  <dd className="mt-0.5 font-medium text-slate-900 tabular-nums">
                    {formatDateTime(activeRoute.hora_inicio)}
                  </dd>
                </div>
                <div>
                  <dt className="text-slate-500">Tiempo transcurrido</dt>
                  <dd className="mt-0.5 font-medium text-slate-900 tabular-nums">
                    {formatDuration(activeRoute.hora_inicio)}
                  </dd>
                </div>
              </dl>

              <RouteMapPreview
                originLat={activeCoords.originLat}
                originLon={activeCoords.originLon}
                destLat={activeCoords.destLat}
                destLon={activeCoords.destLon}
                status={activeRoute.estado}
              />
            </section>

            <section className="space-y-5 rounded-lg border border-slate-200 bg-white p-5">
              <div>
                <h2 className="text-sm font-semibold text-slate-900">Finalizar recorrido</h2>
                <p className="mt-1 text-xs text-slate-500">
                  Puedes dejar las coordenadas vacías para que el sistema genere el destino y
                  calcule automáticamente la distancia recorrida.
                </p>
              </div>

              {closeErrors.coords ? (
                <AlertBanner variant="warning" message={closeErrors.coords} />
              ) : null}

              <form onSubmit={handleCloseRoute} noValidate className="space-y-3.5">
                <MapPicker
                  label="Seleccionar punto de destino en el mapa (opcional)"
                  hint="Haz clic en el mapa para llenar latitud y longitud, o déjalo vacío para cálculo automático."
                  lat={destLat.trim() !== '' ? Number(destLat) : null}
                  lon={destLon.trim() !== '' ? Number(destLon) : null}
                  originLat={activeCoords.originLat}
                  originLon={activeCoords.originLon}
                  onChange={(coords) => {
                    if (!coords) {
                      setDestLat('');
                      setDestLon('');
                    } else {
                      setDestLat(String(coords.lat));
                      setDestLon(String(coords.lon));
                    }
                  }}
                />

                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                  <Input
                    label="Latitud destino (opcional)"
                    name="destLat"
                    type="number"
                    step="any"
                    placeholder="Ej. 3.4372…"
                    value={destLat}
                    onChange={(e) => setDestLat(e.target.value)}
                    error={closeErrors.lat}
                  />
                  <Input
                    label="Longitud destino (opcional)"
                    name="destLon"
                    type="number"
                    step="any"
                    placeholder="Ej. -76.5225…"
                    value={destLon}
                    onChange={(e) => setDestLon(e.target.value)}
                    error={closeErrors.lon}
                  />
                </div>

                <Button
                  type="submit"
                  loading={closingRoute}
                  className="w-full"
                  icon={<FiCheckCircle className="h-3.5 w-3.5" />}
                >
                  {closingRoute ? 'Finalizando ruta…' : 'Finalizar ruta'}
                </Button>
              </form>

              <div className="border-t border-slate-100 pt-4">
                <p className="text-xs text-slate-500">
                  ¿Necesitas registrar un tanqueo o reportar una avería durante este recorrido?
                </p>
                <Link
                  to="/conductor/combustible-incidentes"
                  className="mt-2 inline-flex items-center gap-1.5 text-xs font-medium text-[#15803D] hover:text-[#166534] hover:underline"
                >
                  <FiAlertTriangle className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Ir a combustible e incidentes en ruta</span>
                </Link>
              </div>
            </section>
          </div>
        )
      ) : null}

      {activeTab === 'assignments' ? (
        <div className="space-y-4">
          {assignmentsError ? (
            <AlertBanner
              variant="warning"
              title="Servicio de asignaciones no disponible temporalmente"
              message={assignmentsError.message}
              onRetry={refreshAll}
            />
          ) : null}

          <section className="rounded-lg border border-slate-200 bg-white p-4">
            <h2 className="text-xs font-semibold text-slate-900">
              Inicio directo por identificador de asignación
            </h2>
            <p className="mt-0.5 text-xs text-slate-500">
              Si ya conoces el código de una asignación pendiente, puedes iniciar la ruta
              directamente.
            </p>
            <form
              onSubmit={(e) => {
                e.preventDefault();
                handleStartRoute(manualAssignmentId);
              }}
              className="mt-3 flex flex-col gap-2 sm:flex-row sm:items-end"
            >
              <div className="flex-1">
                <Input
                  label="ID de asignación"
                  name="manualAssignmentId"
                  placeholder="Ej. f47ac10b-58cc-4372-a567-0e02b2c3d479…"
                  value={manualAssignmentId}
                  onChange={(e) => setManualAssignmentId(e.target.value)}
                />
              </div>
              <Button
                type="submit"
                disabled={!manualAssignmentId.trim()}
                loading={startingId === manualAssignmentId.trim() && manualAssignmentId.trim() !== ''}
                icon={<FiPlay className="h-3.5 w-3.5" />}
              >
                Iniciar ruta
              </Button>
            </form>
          </section>

          <DataTable
            columns={assignmentColumns}
            rows={assignments}
            rowKey={(row) => row.id}
            loading={loading}
            emptyTitle="Sin asignaciones registradas"
            emptyDescription="Cuando se te asigne una solicitud operativa aparecerá aquí para iniciar el recorrido."
          />
        </div>
      ) : null}

      {activeTab === 'history' ? (
        <div className="space-y-4">
          <div className="flex flex-col gap-3 rounded-lg border border-slate-200 bg-white p-4 lg:flex-row lg:items-end">
            <div className="flex-1">
              <Input
                label="Consulta puntual por ID de asignación o ruta"
                name="lookupQuery"
                placeholder="Ingresa el código de asignación o ruta…"
                value={lookupQuery}
                onChange={(e) => setLookupQuery(e.target.value)}
              />
            </div>
            <div className="flex flex-wrap gap-2">
              <Button
                variant="secondary"
                disabled={!lookupQuery.trim()}
                loading={loadingDetail}
                onClick={handleLookupByAssignment}
                icon={<FiSearch className="h-3.5 w-3.5" />}
              >
                Por asignación
              </Button>
              <Button
                variant="secondary"
                disabled={!lookupQuery.trim()}
                loading={loadingDetail}
                onClick={handleLookupByRouteId}
              >
                Por ruta
              </Button>
            </div>
            <div className="w-full lg:w-48">
              <CustomSelect
                label="Filtrar estado"
                value={historyStatusFilter}
                options={HISTORY_STATUS_OPTIONS}
                onChange={setHistoryStatusFilter}
              />
            </div>
          </div>

          {routesError ? (
            <AlertBanner variant="error" message={routesError.message} onRetry={refreshAll} />
          ) : null}

          <DataTable
            columns={routeColumns}
            rows={closedRoutes}
            rowKey={(row) => row.id}
            loading={loading}
            emptyTitle="Sin rutas en tu historial"
            emptyDescription="Tus recorridos iniciados, finalizados o interrumpidos se listarán aquí."
          />
        </div>
      ) : null}

      {activeTab === 'profile' ? (
        <section className="rounded-lg border border-slate-200 bg-white p-5">
          <h2 className="text-sm font-semibold text-slate-900">Mi perfil de conductor</h2>
          <p className="mt-1 text-xs text-slate-500">
            Información registrada en tu perfil de conductor corporativo.
          </p>

          {profileError ? (
            <AlertBanner
              variant="warning"
              title="No fue posible consultar el registro en Conductores"
              message={profileError.message}
              onRetry={refreshAll}
              className="mt-4"
            />
          ) : null}

          <dl className="mt-4 grid grid-cols-1 gap-4 border-t border-slate-100 pt-4 text-xs sm:grid-cols-2 lg:grid-cols-3">
            <div>
              <dt className="text-slate-500">Usuario corporativo</dt>
              <dd className="mt-1 font-medium text-slate-900">{session?.username}</dd>
            </div>
            <div>
              <dt className="text-slate-500">Correo electrónico</dt>
              <dd className="mt-1 font-medium text-slate-900">{profile?.email ?? session?.email}</dd>
            </div>
            <div>
              <dt className="text-slate-500">Código de conductor</dt>
              <dd className="mt-1 font-medium text-slate-900 tabular-nums break-all">
                {session?.driverId ?? 'No asignado en token'}
              </dd>
            </div>
            {profile ? (
              <>
                <div>
                  <dt className="text-slate-500">Nombre completo</dt>
                  <dd className="mt-1 font-medium text-slate-900">{profile.full_name}</dd>
                </div>
                <div>
                  <dt className="text-slate-500">Documento de identidad</dt>
                  <dd className="mt-1 font-medium text-slate-900 tabular-nums">
                    {profile.document_number}
                  </dd>
                </div>
                <div>
                  <dt className="text-slate-500">Estado operativo</dt>
                  <dd className="mt-1">
                    <StatusText status={profile.status} />
                  </dd>
                </div>
              </>
            ) : null}
          </dl>
        </section>
      ) : null}

      <Modal
        open={Boolean(selectedRoute)}
        onClose={() => setSelectedRoute(null)}
        title="Detalle del recorrido"
        subtitle={selectedRoute ? `Ruta ${selectedRoute.id}` : undefined}
        size="lg"
      >
        {selectedRoute ? (
          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <StatusText status={selectedRoute.estado} />
              <span className="text-xs font-semibold text-slate-800 tabular-nums">
                Distancia: {formatNumber(selectedRoute.distancia_recorrida_km, 'km')}
              </span>
            </div>

            <dl className="grid grid-cols-1 gap-3 rounded-md border border-slate-100 bg-slate-50 p-3.5 text-xs sm:grid-cols-2">
              <div>
                <dt className="text-slate-500">Asignación</dt>
                <dd className="mt-0.5 font-medium text-slate-900 tabular-nums break-all">
                  {selectedRoute.asignacion_id}
                </dd>
              </div>
              <div>
                <dt className="text-slate-500">Vehículo</dt>
                <dd className="mt-0.5 font-medium text-slate-900 tabular-nums break-all">
                  {selectedRoute.vehiculo_id}
                </dd>
              </div>
              <div>
                <dt className="text-slate-500">Hora inicio</dt>
                <dd className="mt-0.5 font-medium text-slate-900 tabular-nums">
                  {formatDateTime(selectedRoute.hora_inicio)}
                </dd>
              </div>
              <div>
                <dt className="text-slate-500">Hora fin</dt>
                <dd className="mt-0.5 font-medium text-slate-900 tabular-nums">
                  {formatDateTime(selectedRoute.hora_fin)}
                </dd>
              </div>
            </dl>

            <RouteMapPreview
              originLat={selectedCoords.originLat}
              originLon={selectedCoords.originLon}
              destLat={selectedCoords.destLat}
              destLon={selectedCoords.destLon}
              status={selectedRoute.estado}
            />
          </div>
        ) : null}
      </Modal>
    </div>
  );
}
