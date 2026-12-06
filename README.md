# FleetOps — Frontend Corporativo (`FleetCorp S.A.`)

Aplicación web en **TypeScript + React + Vite + Tailwind CSS** orientada a roles para operar los **10 microservicios del ecosistema FleetOps** a través de **AWS API Gateway** y autenticación **AWS Cognito**.

## Arquitectura por capas

```text
src/
├── page/                     # Orquestadores de página (1 por vista)
├── features/                 # 11 módulos Manage{Page}
│   └── Manage{Nombre}/
│       ├── components/       # Vistas y formularios del dominio
│       ├── hooks/            # Estado, validación y ciclo de vida
│       ├── services/         # Consumo Axios de los endpoints del módulo
│       ├── utils/            # Validadores y transformadores puros
│       └── styles/           # Estilos específicos del módulo
├── shared/                   # Componentes, contextos, cliente Axios, utilidades y estilos compartidos
└── router/                   # Rutas privadas con control de acceso por rol (RBAC)
```

## Roles y rutas habilitadas

| Rol Cognito | Usuario de prueba | Ruta de inicio | Módulos disponibles |
| :--- | :--- | :--- | :--- |
| `FLEET_ADMIN` | `admin1` | `/vehiculos` | Vehículos (G7), Conductores y Documentos (G9/G1), Asignaciones (G2), Mantenimiento (G3), Incidentes y Alertas (G5/G4), Telemetría y Combustible (G6/G8), Reportes (G10), Solicitudes |
| `DRIVER` | `driver1`, `driver2`, `driver_ghost`, `driver_noid` | `/conductor/rutas` | Mis rutas y asignaciones (G6/G2/G9), Combustible e incidentes en ruta (G8/G5) |
| `MAINTENANCE_TECHNICIAN` | `tech1` | `/mantenimiento` | Mis órdenes y bitácora (G3), Inventario solo lectura (G7), Incidentes y alertas (G5/G4) |
| `MANAGEMENT` | `manager1` | `/gerencia/reportes` | Reportes ejecutivos (G10), Telemetría y combustible (G6/G8), Incidentes y alertas (G5/G4), Vehículos y cumplimiento (G7/G1) |
| `EMPLOYEE` | `employee1` | `/empleado/solicitudes` | Portal de solicitudes de vehículo y seguimiento (G2) |

## Ejecución local

```bash
npm install
npm run dev
```

Durante desarrollo (`npm run dev`), Vite expone un proxy `/api` → `VITE_API_GATEWAY_URL` para evitar bloqueos CORS en `localhost`.

## Compilación de producción

```bash
npm run build
```
