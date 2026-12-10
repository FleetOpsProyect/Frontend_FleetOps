import { lazy, Suspense } from 'react';
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { LoginPage } from '../page/LoginPage';
import { NotFoundPage } from '../page/NotFoundPage';
import { LoadingState } from '../shared/components/LoadingState';
import { PrivateRoute } from '../shared/components/PrivateRoute';
import { useAuth } from '../shared/context/AuthContext';
import { getHomeRouteForRole } from '../shared/utils/roles';

const EmployeePortalPage = lazy(() =>
  import('../page/EmployeePortalPage').then((m) => ({ default: m.EmployeePortalPage })),
);
const DriverRoutesPage = lazy(() =>
  import('../page/DriverRoutesPage').then((m) => ({ default: m.DriverRoutesPage })),
);
const DriverFuelIncidentsPage = lazy(() =>
  import('../page/DriverFuelIncidentsPage').then((m) => ({ default: m.DriverFuelIncidentsPage })),
);
const VehiclesPage = lazy(() =>
  import('../page/VehiclesPage').then((m) => ({ default: m.VehiclesPage })),
);
const DriversDocsPage = lazy(() =>
  import('../page/DriversDocsPage').then((m) => ({ default: m.DriversDocsPage })),
);
const DocumentsPage = lazy(() =>
  import('../page/DocumentsPage').then((m) => ({ default: m.DocumentsPage })),
);
const AssignmentsPage = lazy(() =>
  import('../page/AssignmentsPage').then((m) => ({ default: m.AssignmentsPage })),
);
const MaintenancePage = lazy(() =>
  import('../page/MaintenancePage').then((m) => ({ default: m.MaintenancePage })),
);
const IncidentsAlertsPage = lazy(() =>
  import('../page/IncidentsAlertsPage').then((m) => ({ default: m.IncidentsAlertsPage })),
);
const NotificationsPage = lazy(() =>
  import('../page/NotificationsPage').then((m) => ({ default: m.NotificationsPage })),
);
const TelemetryAuditPage = lazy(() =>
  import('../page/TelemetryAuditPage').then((m) => ({ default: m.TelemetryAuditPage })),
);
const ExecutiveReportsPage = lazy(() =>
  import('../page/ExecutiveReportsPage').then((m) => ({ default: m.ExecutiveReportsPage })),
);
const UsersPage = lazy(() =>
  import('../page/UsersPage').then((m) => ({ default: m.UsersPage })),
);

function RootRedirect() {
  const { isAuthenticated, session } = useAuth();
  if (!isAuthenticated || !session) {
    return <Navigate to="/login" replace />;
  }
  return <Navigate to={getHomeRouteForRole(session.role)} replace />;
}

function PageFallback() {
  return <LoadingState variant="spinner" label="Cargando módulo…" />;
}

export function AppRouter() {
  return (
    <BrowserRouter>
      <Suspense fallback={<PageFallback />}>
        <Routes>
          <Route path="/" element={<RootRedirect />} />
          <Route path="/login" element={<LoginPage />} />

          <Route
            path="/empleado/solicitudes"
            element={
              <PrivateRoute allowedRoles={['EMPLOYEE', 'FLEET_ADMIN']}>
                <EmployeePortalPage />
              </PrivateRoute>
            }
          />

          <Route
            path="/conductor/rutas"
            element={
              <PrivateRoute allowedRoles={['DRIVER']}>
                <DriverRoutesPage />
              </PrivateRoute>
            }
          />

          <Route
            path="/conductor/combustible-incidentes"
            element={
              <PrivateRoute allowedRoles={['DRIVER']}>
                <DriverFuelIncidentsPage />
              </PrivateRoute>
            }
          />

          <Route
            path="/vehiculos"
            element={
              <PrivateRoute allowedRoles={['FLEET_ADMIN']}>
                <VehiclesPage />
              </PrivateRoute>
            }
          />

          <Route
            path="/conductores"
            element={
              <PrivateRoute allowedRoles={['FLEET_ADMIN']}>
                <DriversDocsPage />
              </PrivateRoute>
            }
          />

          <Route
            path="/documentacion"
            element={
              <PrivateRoute allowedRoles={['FLEET_ADMIN']}>
                <DocumentsPage />
              </PrivateRoute>
            }
          />

          <Route
            path="/conductores-documentacion"
            element={<Navigate to="/conductores" replace />}
          />

          <Route
            path="/asignaciones"
            element={
              <PrivateRoute allowedRoles={['FLEET_ADMIN']}>
                <AssignmentsPage />
              </PrivateRoute>
            }
          />

          <Route
            path="/mantenimiento"
            element={
              <PrivateRoute allowedRoles={['MAINTENANCE_TECHNICIAN', 'FLEET_ADMIN']}>
                <MaintenancePage />
              </PrivateRoute>
            }
          />

          <Route
            path="/incidentes"
            element={
              <PrivateRoute allowedRoles={['FLEET_ADMIN', 'MAINTENANCE_TECHNICIAN', 'MANAGEMENT']}>
                <IncidentsAlertsPage />
              </PrivateRoute>
            }
          />

          <Route
            path="/notificaciones"
            element={
              <PrivateRoute allowedRoles={['FLEET_ADMIN', 'MANAGEMENT']}>
                <NotificationsPage />
              </PrivateRoute>
            }
          />

          <Route path="/incidentes-alertas" element={<Navigate to="/incidentes" replace />} />

          <Route
            path="/telemetria-combustible"
            element={
              <PrivateRoute allowedRoles={['FLEET_ADMIN', 'MANAGEMENT']}>
                <TelemetryAuditPage />
              </PrivateRoute>
            }
          />

          <Route
            path="/gerencia/reportes"
            element={
              <PrivateRoute allowedRoles={['MANAGEMENT', 'FLEET_ADMIN']}>
                <ExecutiveReportsPage />
              </PrivateRoute>
            }
          />

          <Route
            path="/usuarios"
            element={
              <PrivateRoute allowedRoles={['FLEET_ADMIN']}>
                <UsersPage />
              </PrivateRoute>
            }
          />

          <Route path="*" element={<NotFoundPage />} />
        </Routes>
      </Suspense>
    </BrowserRouter>
  );
}
