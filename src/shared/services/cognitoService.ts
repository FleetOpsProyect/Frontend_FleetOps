import axios from 'axios';
import type { AuthSession, UserRole } from '../types/domain';
import { normalizeCognitoError } from '../utils/errorHandler';
import { resolveRoleFromGroups } from '../utils/roles';

const COGNITO_URL =
  import.meta.env.VITE_COGNITO_URL || 'https://cognito-idp.us-east-1.amazonaws.com/';
const COGNITO_CLIENT_ID =
  import.meta.env.VITE_COGNITO_CLIENT_ID || '2o56a6s9hml2mv078c983mqt5n';

export const DIDACTIC_NO_AUTH_USERNAME = 'demo_sin_permisos';

export interface RolePresetAccount {
  key: string;
  label: string;
  role: UserRole;
  username: string;
  password: string;
  note?: string;
  isDidacticNoAuth?: boolean;
}

export const ROLE_PRESET_ACCOUNTS: RolePresetAccount[] = [
  {
    key: 'admin1',
    label: 'Administrador de flota (admin1)',
    role: 'FLEET_ADMIN',
    username: import.meta.env.VITE_ADMIN_USER || 'admin1',
    password: import.meta.env.VITE_ADMIN_PASSWORD || '',
  },
  {
    key: 'driver1',
    label: 'Conductor principal (driver1)',
    role: 'DRIVER',
    username: import.meta.env.VITE_DRIVER_USER || 'driver1',
    password: import.meta.env.VITE_DRIVER_PASSWORD || '',
  },
  {
    key: 'driver2',
    label: 'Conductor secundario (driver2)',
    role: 'DRIVER',
    username: import.meta.env.VITE_DRIVER2_USER || 'driver2',
    password: import.meta.env.VITE_DRIVER2_PASSWORD || '',
  },
  {
    key: 'driver_ghost',
    label: 'Conductor prueba sin historial (driver_ghost)',
    role: 'DRIVER',
    username: import.meta.env.VITE_DRIVER_GHOST_USER || 'driver_ghost',
    password: import.meta.env.VITE_DRIVER_GHOST_PASSWORD || '',
    note: 'Perfil de prueba con ID de conductor sin registros',
  },
  {
    key: 'driver_noid',
    label: 'Conductor sin custom:driver_id (driver_noid)',
    role: 'DRIVER',
    username: import.meta.env.VITE_DRIVER_NOID_USER || 'driver_noid',
    password: import.meta.env.VITE_DRIVER_NOID_PASSWORD || '',
    note: 'Perfil de prueba sin identificador en token',
  },
  {
    key: 'tech1',
    label: 'Técnico de mantenimiento (tech1)',
    role: 'MAINTENANCE_TECHNICIAN',
    username: import.meta.env.VITE_TECH_USER || 'tech1',
    password: import.meta.env.VITE_TECH_PASSWORD || '',
  },
  {
    key: 'manager1',
    label: 'Gerencia de operaciones (manager1)',
    role: 'MANAGEMENT',
    username: import.meta.env.VITE_MANAGER_USER || 'manager1',
    password: import.meta.env.VITE_MANAGER_PASSWORD || '',
  },
  {
    key: 'employee1',
    label: 'Empleado solicitante (employee1)',
    role: 'EMPLOYEE',
    username: import.meta.env.VITE_EMPLOYEE_USER || 'employee1',
    password: import.meta.env.VITE_EMPLOYEE_PASSWORD || '',
  },
  {
    key: 'demo_sin_permisos',
    label: 'Prueba didáctica: Admin sin credenciales (401/403)',
    role: 'FLEET_ADMIN',
    username: DIDACTIC_NO_AUTH_USERNAME,
    password: 'sin-credenciales-demo',
    note: 'Abre vistas de administrador sin token válido para demostrar rechazo del API Gateway',
    isDidacticNoAuth: true,
  },
];

interface DecodedJwtClaims {
  sub?: string;
  email?: string;
  exp?: number;
  'cognito:username'?: string;
  'cognito:groups'?: string[];
  'custom:driver_id'?: string;
  'custom:conductor_id'?: string;
  conductor_id?: string;
}

export function decodeJwtPayload(token: string): DecodedJwtClaims {
  const parts = token.split('.');
  if (parts.length < 2) return {};
  const base64 = parts[1].replace(/-/g, '+').replace(/_/g, '/');
  const padded = base64 + '='.repeat((4 - (base64.length % 4)) % 4);
  const binary = atob(padded);
  const bytes = Uint8Array.from(binary, (c) => c.charCodeAt(0));
  const json = new TextDecoder().decode(bytes);
  return JSON.parse(json) as DecodedJwtClaims;
}

export function isSessionExpired(session: AuthSession | null): boolean {
  if (!session) return true;
  return Date.now() >= session.expiresAt * 1000 - 30_000;
}

export function createDidacticNoAuthSession(): AuthSession {
  return {
    idToken: '',
    username: DIDACTIC_NO_AUTH_USERNAME,
    email: 'demo.sinpermisos@fleetcorp.com.co',
    sub: 'didactic-no-auth',
    role: 'FLEET_ADMIN',
    groups: ['FLEET_ADMIN'],
    driverId: null,
    expiresAt: Math.floor(Date.now() / 1000) + 3600,
    isDidacticNoAuth: true,
  };
}

export async function authenticateWithCognito(
  username: string,
  password: string,
): Promise<AuthSession> {
  if (username.trim() === DIDACTIC_NO_AUTH_USERNAME) {
    return createDidacticNoAuthSession();
  }
  try {
    const response = await axios.post<{
      AuthenticationResult?: { IdToken?: string; AccessToken?: string };
    }>(
      COGNITO_URL,
      {
        AuthFlow: 'USER_PASSWORD_AUTH',
        ClientId: COGNITO_CLIENT_ID,
        AuthParameters: {
          USERNAME: username.trim(),
          PASSWORD: password,
        },
      },
      {
        timeout: 10000,
        headers: {
          'Content-Type': 'application/x-amz-json-1.1',
          'X-Amz-Target': 'AWSCognitoIdentityProviderService.InitiateAuth',
        },
      },
    );

    const idToken = response.data.AuthenticationResult?.IdToken;
    if (!idToken) {
      throw new Error('AWS Cognito no devolvió un token de sesión válido.');
    }

    const claims = decodeJwtPayload(idToken);
    const groups = Array.isArray(claims['cognito:groups']) ? claims['cognito:groups'] : [];
    const role = resolveRoleFromGroups(groups);
    const driverId =
      claims['custom:driver_id'] ?? claims['custom:conductor_id'] ?? claims.conductor_id ?? null;

    return {
      idToken,
      accessToken: response.data.AuthenticationResult?.AccessToken,
      username: claims['cognito:username'] || username.trim(),
      email: claims.email || `${username.trim()}@fleetcorp.com.co`,
      sub: claims.sub || username.trim(),
      role,
      groups,
      driverId,
      expiresAt: claims.exp ?? Math.floor(Date.now() / 1000) + 3600,
    };
  } catch (error) {
    throw new Error(normalizeCognitoError(error));
  }
}
