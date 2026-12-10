import {
  AdminAddUserToGroupCommand,
  AdminCreateUserCommand,
  AdminSetUserPasswordCommand,
  CognitoIdentityProviderClient,
} from '@aws-sdk/client-cognito-identity-provider';
import crypto from 'node:crypto';

interface VercelRequest {
  method?: string;
  headers: Record<string, string | string[] | undefined>;
  body?: unknown;
}

interface VercelResponse {
  status: (code: number) => VercelResponse;
  json: (data: unknown) => void;
}

const ALLOWED_GROUPS = new Set([
  'FLEET_ADMIN',
  'MANAGEMENT',
  'EMPLOYEE',
  'MAINTENANCE_TECHNICIAN',
  'DRIVER',
]);

function decodeJwtPayload(token: string): Record<string, unknown> | null {
  try {
    const parts = token.split('.');
    if (parts.length < 2) return null;
    const base64 = parts[1].replace(/-/g, '+').replace(/_/g, '/');
    const json = Buffer.from(base64, 'base64').toString('utf8');
    return JSON.parse(json) as Record<string, unknown>;
  } catch {
    return null;
  }
}

function generateSecurePassword(): string {
  const randomPart = crypto.randomBytes(4).toString('hex');
  return `Fleet#${randomPart}26A`;
}

function sanitizeUsername(raw: string): string {
  return raw
    .trim()
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9._-]/g, '_')
    .replace(/_+/g, '_')
    .slice(0, 40);
}

export default async function handler(req: VercelRequest, res: VercelResponse) {
  if (req.method !== 'POST') {
    return res.status(405).json({ message: 'Método no permitido. Usa POST.' });
  }

  const authHeader = Array.isArray(req.headers.authorization)
    ? req.headers.authorization[0]
    : req.headers.authorization;

  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    return res.status(401).json({ message: 'Se requiere token de administrador.' });
  }

  const token = authHeader.slice(7).trim();
  const claims = decodeJwtPayload(token);
  const groups = Array.isArray(claims?.['cognito:groups']) ? claims['cognito:groups'] : [];
  if (!groups.includes('FLEET_ADMIN')) {
    return res
      .status(403)
      .json({ message: 'Solo un FLEET_ADMIN puede crear usuarios en Cognito.' });
  }

  const region = process.env.AWS_REGION || 'us-east-1';
  const userPoolId = process.env.COGNITO_USER_POOL_ID;
  const accessKeyId = process.env.AWS_ACCESS_KEY_ID;
  const secretAccessKey = process.env.AWS_SECRET_ACCESS_KEY;
  const sessionToken = process.env.AWS_SESSION_TOKEN;

  if (!userPoolId || !accessKeyId || !secretAccessKey) {
    return res.status(503).json({
      message:
        'Faltan variables privadas en Vercel (COGNITO_USER_POOL_ID, AWS_ACCESS_KEY_ID, AWS_SECRET_ACCESS_KEY).',
    });
  }

  const body = (typeof req.body === 'string' ? JSON.parse(req.body) : req.body) as {
    role?: string;
    username?: string;
    full_name?: string;
    email?: string;
    entity_id?: string;
  } | null;

  const role = (body?.role ?? '').trim().toUpperCase();
  const email = (body?.email ?? '').trim();
  const fullName = (body?.full_name ?? '').trim();
  const entityId = (body?.entity_id ?? '').trim();

  if (!ALLOWED_GROUPS.has(role)) {
    return res.status(400).json({ message: 'Rol de usuario no válido.' });
  }
  if (!email) {
    return res.status(400).json({ message: 'El correo electrónico es obligatorio.' });
  }

  const rawUsername =
    body?.username?.trim() || `${role.toLowerCase().split('_')[0]}_${email.split('@')[0]}`;
  const username = sanitizeUsername(rawUsername);
  if (username.length < 3) {
    return res.status(400).json({ message: 'El nombre de usuario debe tener al menos 3 caracteres.' });
  }

  const password = generateSecurePassword();

  const client = new CognitoIdentityProviderClient({
    region,
    credentials: {
      accessKeyId,
      secretAccessKey,
      ...(sessionToken ? { sessionToken } : {}),
    },
  });

  const userAttributes = [
    { Name: 'email', Value: email },
    { Name: 'email_verified', Value: 'true' },
    ...(fullName ? [{ Name: 'name', Value: fullName }] : []),
    ...(role === 'DRIVER' && entityId ? [{ Name: 'custom:driver_id', Value: entityId }] : []),
  ];

  try {
    await client.send(
      new AdminCreateUserCommand({
        UserPoolId: userPoolId,
        Username: username,
        MessageAction: 'SUPPRESS',
        UserAttributes: userAttributes,
      }),
    );

    await client.send(
      new AdminSetUserPasswordCommand({
        UserPoolId: userPoolId,
        Username: username,
        Password: password,
        Permanent: true,
      }),
    );

    await client.send(
      new AdminAddUserToGroupCommand({
        UserPoolId: userPoolId,
        Username: username,
        GroupName: role,
      }),
    );

    return res.status(200).json({
      username,
      password,
      role,
      entity_id: entityId || null,
    });
  } catch (err) {
    const message =
      err instanceof Error ? err.message : 'Error inesperado al crear usuario en AWS Cognito.';
    return res.status(502).json({ message });
  }
}
