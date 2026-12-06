# FleetOps — Catálogo de Mockups Visuales UI/UX (`FleetCorp S.A.`)

Colección completa de **12 pantallas corporativas en alta resolución (16:9 · 1376×768)** que cubren los **10 microservicios** y los **5 roles** del ecosistema **FleetOps** (`FLEET_ADMIN`, `DRIVER`, `MAINTENANCE_TECHNICIAN`, `MANAGEMENT`, `EMPLOYEE`), organizadas por dependencia y labor operativa.

---

## Sistema de Diseño Corporativo (Design Tokens)

Todas las pantallas comparten una misma línea gráfica B2B empresarial (inspirada en estándares de precisión operativa como Stripe, Linear y Samsara), diseñada para legibilidad prolongada, contraste WCAG AA y cero ruido visual:

| Token | Valor | Uso |
| :--- | :--- | :--- |
| **Sidebar corporativo** | `#0F172A` | Navegación lateral fija (`248px`) con identidad FleetOps |
| **Lienzo principal** | `#F8FAFC` | Fondo general de trabajo limpio y descansado |
| **Superficies / Tarjetas** | `#FFFFFF` + borde `1px solid #E2E8F0` | Contenedores planos, tablas y tarjetas KPI (radio `8–10px`) |
| **Acento primario (CTA)** | `#15803D` | Botones principales, foco activo y estado saludable |
| **Texto primario / secundario** | `#0F172A` / `#64748B` | Jerarquía tipográfica sobria (`Inter`, cifras tabulares) |
| **Semántica operativa** | Verde `#15803D` · Ámbar `#B45309` · Carmesí `#B91C1C` · Azul `#1D4ED8` | Estados de flota, severidad de incidentes y alertas de vencimiento |

---

## Inventario de Pantallas por Dependencia y Labor

### 01. Acceso Corporativo y Portal del Empleado (`01_acceso_y_portal_empleado/`)
Pantallas de entrada federada con AWS Cognito (RBAC) y autogestión de solicitudes de vehículos por parte de empleados.

| # | Archivo | Pantalla | Rol / Microservicios |
| :-: | :--- | :--- | :--- |
| 01 | [`01_login_corporativo.jpg`](01_acceso_y_portal_empleado/01_login_corporativo.jpg) | Inicio de Sesión Corporativo (AWS Cognito · RBAC) | Todos los roles · Autenticación |
| 02 | [`02_empleado_solicitudes_asignacion.jpg`](01_acceso_y_portal_empleado/02_empleado_solicitudes_asignacion.jpg) | Portal del Empleado: Solicitudes de Vehículo y Seguimiento | `EMPLOYEE` · G2 Asignaciones |

---

### 02. Operación en Ruta del Conductor (`02_operacion_conductor/`)
Vistas enfocadas en el flujo diario del conductor (incluyendo vista adaptativa escritorio + móvil para operación en campo).

| # | Archivo | Pantalla | Rol / Microservicios |
| :-: | :--- | :--- | :--- |
| 03 | [`03_conductor_ruta_actual_y_cierre.jpg`](02_operacion_conductor/03_conductor_ruta_actual_y_cierre.jpg) | Ruta Activa y Cierre de Recorrido (Haversine · Web + Móvil) | `DRIVER` · G6 Telemetría (`GET /route/my_routes`, `POST /route/{id}/close`) |
| 04 | [`04_conductor_asignaciones_e_historial.jpg`](02_operacion_conductor/04_conductor_asignaciones_e_historial.jpg) | Mis Asignaciones Pendientes e Historial Propio de Rutas | `DRIVER` · G2 Asignaciones, G6 Telemetría (HU-01 / HU-02) |
| 05 | [`05_conductor_combustible_e_incidentes.jpg`](02_operacion_conductor/05_conductor_combustible_e_incidentes.jpg) | Registro de Tanqueo y Reporte de Incidentes en Ruta (Proceso 2B) | `DRIVER` · G8 Combustible, G5 Incidentes |

---

### 03. Administración de Flota (`03_administracion_flota/`)
Operación centralizada del inventario vehicular, cumplimiento legal documental, habilitación de conductores y asignaciones.

| # | Archivo | Pantalla | Rol / Microservicios |
| :-: | :--- | :--- | :--- |
| 06 | [`06_admin_inventario_vehiculos.jpg`](03_administracion_flota/06_admin_inventario_vehiculos.jpg) | Inventario de Vehículos y Estado de Odómetro | `FLEET_ADMIN` · G7 Vehículos |
| 07 | [`07_admin_conductores_y_documentacion.jpg`](03_administracion_flota/07_admin_conductores_y_documentacion.jpg) | Conductores, Licencias, Alta Médica y Documentación Legal (SOAT / Tecnomecánica) | `FLEET_ADMIN` · G1 Documentación y Seguros, G9 Conductores |
| 08 | [`08_admin_gestion_asignaciones.jpg`](03_administracion_flota/08_admin_gestion_asignaciones.jpg) | Gestión y Trazabilidad de Asignaciones de Flota | `FLEET_ADMIN` · G2 Asignaciones |

---

### 04. Mantenimiento Técnico e Incidentes (`04_mantenimiento_e_incidentes/`)
Atención correctiva y preventiva en taller, trazabilidad automática de incidentes graves (Proceso 2B vía SNS/SQS) y bandeja de alertas tempranas con acuse de lectura.

| # | Archivo | Pantalla | Rol / Microservicios |
| :-: | :--- | :--- | :--- |
| 09 | [`09_tecnico_ordenes_mantenimiento.jpg`](04_mantenimiento_e_incidentes/09_tecnico_ordenes_mantenimiento.jpg) | Portal Técnico: Órdenes Correctivas/Preventivas y Bitácora de Reparación | `MAINTENANCE_TECHNICIAN` · G3 Mantenimiento (`GET /maintenance/my_orders`) |
| 10 | [`10_panel_incidentes_y_alertas.jpg`](04_mantenimiento_e_incidentes/10_panel_incidentes_y_alertas.jpg) | Centro de Incidentes en Ruta y Bandeja de Alertas Tempranas | `FLEET_ADMIN` / `MAINTENANCE_TECHNICIAN` · G5 Incidentes, G4 Notificaciones |

---

### 05. Telemetría, Combustible y Gerencia (`05_telemetria_y_gerencia/`)
Auditoría geoespacial de recorridos, detección de anomalías de consumo (`km/galón`) y consolidado ejecutivo de KPIs para la toma de decisiones gerenciales.

| # | Archivo | Pantalla | Rol / Microservicios |
| :-: | :--- | :--- | :--- |
| 11 | [`11_auditoria_telemetria_y_combustible.jpg`](05_telemetria_y_gerencia/11_auditoria_telemetria_y_combustible.jpg) | Auditoría Geoespacial de Telemetría (Haversine) y Control de Combustible | `FLEET_ADMIN` · G6 Telemetría (`GET /route`), G8 Combustible |
| 12 | [`12_gerencia_reportes_kpis.jpg`](05_telemetria_y_gerencia/12_gerencia_reportes_kpis.jpg) | Panel Ejecutivo de Gerencia: Disponibilidad, Mantenimiento y Cumplimiento | `MANAGEMENT` · G10 Reportes Operativos (`GET /reportes/disponibilidad`) |
