/// <reference types="vite/client" />

interface ImportMetaEnv {
  readonly VITE_COGNITO_URL?: string;
  readonly VITE_COGNITO_CLIENT_ID?: string;
  readonly VITE_API_GATEWAY_URL?: string;
  readonly VITE_ADMIN_USER?: string;
  readonly VITE_ADMIN_PASSWORD?: string;
  readonly VITE_DRIVER_USER?: string;
  readonly VITE_DRIVER_PASSWORD?: string;
  readonly VITE_DRIVER2_USER?: string;
  readonly VITE_DRIVER2_PASSWORD?: string;
  readonly VITE_DRIVER_GHOST_USER?: string;
  readonly VITE_DRIVER_GHOST_PASSWORD?: string;
  readonly VITE_DRIVER_NOID_USER?: string;
  readonly VITE_DRIVER_NOID_PASSWORD?: string;
  readonly VITE_TECH_USER?: string;
  readonly VITE_TECH_PASSWORD?: string;
  readonly VITE_MANAGER_USER?: string;
  readonly VITE_MANAGER_PASSWORD?: string;
  readonly VITE_EMPLOYEE_USER?: string;
  readonly VITE_EMPLOYEE_PASSWORD?: string;
}

interface ImportMeta {
  readonly env: ImportMetaEnv;
}
