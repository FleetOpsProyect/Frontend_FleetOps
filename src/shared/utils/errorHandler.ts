import axios from 'axios';
import type { NormalizedApiError } from '../types/domain';

const COGNITO_MESSAGES: Record<string, string> = {
  NotAuthorizedException: 'Usuario o contraseña incorrectos. Verifica tus credenciales corporativas.',
  UserNotFoundException: 'No encontramos una cuenta con ese nombre de usuario.',
  UserNotConfirmedException: 'Tu cuenta aún no ha sido confirmada por el administrador.',
  PasswordResetRequiredException: 'Debes restablecer tu contraseña antes de ingresar.',
  TooManyRequestsException: 'Demasiados intentos en poco tiempo. Espera unos segundos e intenta de nuevo.',
  LimitExceededException: 'Se alcanzó el límite de intentos. Intenta nuevamente más tarde.',
};

const STATUS_FALLBACKS: Record<number, string> = {
  400: 'Revisa los datos ingresados; algunos campos tienen un formato inválido.',
  401: 'Tu sesión expiró o no es válida. Inicia sesión nuevamente.',
  403: 'No tienes permisos para realizar esta acción con tu rol actual.',
  404: 'No se encontró el recurso solicitado o el servicio aún no expone esta ruta.',
  405: 'El servicio en despliegue no admite esta operación temporalmente.',
  409: 'La operación entra en conflicto con el estado actual del registro.',
  422: 'Los datos no cumplen las reglas de negocio requeridas.',
  429: 'Se superó el límite de solicitudes por minuto. Espera un momento e intenta de nuevo.',
  500: 'Ocurrió un error interno en el microservicio. Intenta nuevamente.',
  502: 'No fue posible establecer conexión con el microservicio de respaldo.',
  503: 'Este microservicio no está disponible temporalmente. Puedes reintentar en unos segundos.',
  504: 'El servicio tardó demasiado en responder. Intenta de nuevo.',
};

export function normalizeApiError(error: unknown): NormalizedApiError {
  if (isNormalizedApiError(error)) {
    return error;
  }

  if (axios.isAxiosError(error)) {
    const status = error.response?.status ?? 0;
    const data = error.response?.data as Record<string, unknown> | undefined;
    const isNetworkError = !error.response;

    const fields: Record<string, string> = {};
    const rawErrors =
      (Array.isArray(data?.errors) ? data.errors : null) ??
      (Array.isArray(data?.errores) ? data.errores : null) ??
      (Array.isArray(data?.detalles) ? data.detalles : null);

    if (rawErrors) {
      for (const item of rawErrors) {
        if (item && typeof item === 'object') {
          const entry = item as Record<string, unknown>;
          const field = String(entry.field ?? entry.campo ?? '');
          const detail = String(entry.message ?? entry.mensaje ?? entry.detalle ?? entry.code ?? entry.codigo ?? 'Valor inválido');
          if (field) fields[field] = detail;
        }
      }
    }

    const code = String(data?.code ?? data?.codigo ?? (isNetworkError ? 'NETWORK_ERROR' : `HTTP_${status}`));
    const serverMessage =
      typeof data?.mensaje === 'string'
        ? data.mensaje
        : typeof data?.message === 'string'
          ? data.message
          : typeof data?.detail === 'string'
            ? data.detail
            : '';

    const message = isNetworkError
      ? 'No fue posible conectar con el servidor. Verifica tu conexión e intenta nuevamente.'
      : serverMessage && serverMessage !== 'Not Found' && serverMessage !== 'Service Unavailable'
        ? serverMessage
        : STATUS_FALLBACKS[status] ?? `Error al procesar la solicitud (HTTP ${status}).`;

    return {
      status,
      code,
      message,
      fields,
      isNetworkError,
      isServiceUnavailable: status === 502 || status === 503 || status === 504 || isNetworkError,
    };
  }

  if (error instanceof Error) {
    return {
      status: 0,
      code: 'CLIENT_ERROR',
      message: error.message || 'Ocurrió un error inesperado.',
      fields: {},
      isNetworkError: false,
      isServiceUnavailable: false,
    };
  }

  return {
    status: 0,
    code: 'UNKNOWN_ERROR',
    message: 'Ocurrió un error inesperado. Intenta nuevamente.',
    fields: {},
    isNetworkError: false,
    isServiceUnavailable: false,
  };
}

export function normalizeCognitoError(error: unknown): string {
  if (axios.isAxiosError(error)) {
    const data = error.response?.data as { __type?: string; message?: string } | undefined;
    const rawType = data?.__type?.split('#').pop() ?? '';
    if (rawType && COGNITO_MESSAGES[rawType]) {
      return COGNITO_MESSAGES[rawType];
    }
    if (data?.message) return data.message;
    if (!error.response) {
      return 'No fue posible contactar el servicio de autenticación AWS Cognito.';
    }
  }
  return error instanceof Error ? error.message : 'No fue posible iniciar sesión.';
}

export function isNormalizedApiError(value: unknown): value is NormalizedApiError {
  return (
    typeof value === 'object' &&
    value !== null &&
    'status' in value &&
    'code' in value &&
    'message' in value &&
    'fields' in value
  );
}
