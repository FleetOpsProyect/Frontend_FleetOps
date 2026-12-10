import {
  AdminAddUserToGroupCommand,
  AdminCreateUserCommand,
  AdminSetUserPasswordCommand,
  CognitoIdentityProviderClient,
  ListUsersCommand,
  ListUsersInGroupCommand,
  type AttributeType,
  type UserType,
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

const ORDERED_GROUPS = [
  'FLEET_ADMIN',
  'MANAGEMENT',
  'MAINTENANCE_TECHNICIAN',
  'DRIVER',
  'EMPLOYEE',
] as const;

const ALLOWED_GROUPS = new Set<string>(ORDERED_GROUPS);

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

function getAttr(attrs: AttributeType[] | undefined, name: string): string | undefined {
  return attrs?.find((a) => a.Name === name)?.Value;
}

function resolvePrimaryRole(groups: string[]): string {
  for (const role of ORDERED_GROUPS) {
    if (groups.includes(role)) return role;
  }
  return 'EMPLOYEE';
}

function createCognitoClient() {
  const region = process.env.AWS_REGION || 'us-east-1';
  const userPoolId = process.env.COGNITO_USER_POOL_ID;
  const accessKeyId = process.env.AWS_ACCESS_KEY_ID;
  const secretAccessKey = process.env.AWS_SECRET_ACCESS_KEY;
  const sessionToken = process.env.AWS_SESSION_TOKEN;

  if (!userPoolId || !accessKeyId || !secretAccessKey) {
    return null;
  }

  return {
    userPoolId,
    client: new CognitoIdentityProviderClient({
      region,
      credentials: {
        accessKeyId,
        secretAccessKey,
        ...(sessionToken ? { sessionToken } : {}),
      },
    }),
  };
}

async function listAllPoolUsers(
  client: CognitoIdentityProviderClient,
  userPoolId: string,
): Promise<UserType[]> {
  const all: UserType[] = [];
  let paginationToken: string | undefined;

  for (let page = 0; page < 10; page += 1) {
    const out = await client.send(
      new ListUsersCommand({
        UserPoolId: userPoolId,
        Limit: 60,
        ...(paginationToken ? { PaginationToken: paginationToken } : {}),
      }),
    );
    if (out.Users) all.push(...out.Users);
    if (!out.PaginationToken) break;
    paginationToken = out.PaginationToken;
  }

  return all;
}

async function listAllUsersInGroup(
  client: CognitoIdentityProviderClient,
  userPoolId: string,
  groupName: string,
): Promise<string[]> {
  const usernames: string[] = [];
  let nextToken: string | undefined;

  for (let page = 0; page < 10; page += 1) {
    const out = await client.send(
      new ListUsersInGroupCommand({
        UserPoolId: userPoolId,
        GroupName: groupName,
        Limit: 60,
        ...(nextToken ? { NextToken: nextToken } : {}),
      }),
    );
    for (const user of out.Users ?? []) {
      if (user.Username) usernames.push(user.Username);
    }
    if (!out.NextToken) break;
    nextToken = out.NextToken;
  }

  return usernames;
}

export default async function handler(req: VercelRequest, res: VercelResponse) {
  const method = (req.method ?? '').toUpperCase();
  if (method !== 'GET' && method !== 'POST' && method !== 'PUT') {
    return res.status(405).json({ message: 'Método no permitido. Usa GET, POST o PUT.' });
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
      .json({ message: 'Solo un FLEET_ADMIN puede administrar usuarios de Cognito.' });
  }

  const cfg = createCognitoClient();
  if (!cfg) {
    return res.status(503).json({
      message:
        'Faltan variables privadas en Vercel (COGNITO_USER_POOL_ID, AWS_ACCESS_KEY_ID, AWS_SECRET_ACCESS_KEY).',
    });
  }

  const { client, userPoolId } = cfg;

  // ── GET: Listar todos los usuarios reales del User Pool de Cognito ──
  if (method === 'GET') {
    try {
      const [poolUsers, ...groupResults] = await Promise.all([
        listAllPoolUsers(client, userPoolId),
        ...ORDERED_GROUPS.map((g) =>
          listAllUsersInGroup(client, userPoolId, g).then(
            (members) => ({ group: g, members }),
            () => ({ group: g, members: [] as string[] }),
          ),
        ),
      ]);

      const userGroupsMap = new Map<string, string[]>();
      for (const { group, members } of groupResults) {
        for (const uname of members) {
          const current = userGroupsMap.get(uname) ?? [];
          current.push(group);
          userGroupsMap.set(uname, current);
        }
      }

      const items = poolUsers
        .map((u) => {
          const username = u.Username ?? '';
          const userGroups = userGroupsMap.get(username) ?? [];
          const role = resolvePrimaryRole(userGroups);
          const email = getAttr(u.Attributes, 'email') ?? '';
          const fullName = getAttr(u.Attributes, 'name') ?? username;
          const entityId =
            getAttr(u.Attributes, 'custom:driver_id') ??
            getAttr(u.Attributes, 'custom:conductor_id') ??
            getAttr(u.Attributes, 'custom:technician_id') ??
            null;

          return {
            id: username,
            username,
            full_name: fullName,
            email,
            role,
            groups: userGroups,
            entity_id: entityId,
            persisted_in_db: role === 'DRIVER' || role === 'MAINTENANCE_TECHNICIAN',
            enabled: u.Enabled ?? true,
            status: u.UserStatus ?? 'CONFIRMED',
            created_at: u.UserCreateDate ? u.UserCreateDate.toISOString() : new Date().toISOString(),
          };
        })
        .sort((a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime());

      return res.status(200).json({ items, total: items.length });
    } catch (err) {
      const message =
        err instanceof Error ? err.message : 'Error inesperado al listar usuarios de AWS Cognito.';
      const isAccessDenied =
        message.includes('AccessDenied') || message.includes('not authorized');
      return res.status(isAccessDenied ? 403 : 502).json({
        message: isAccessDenied
          ? 'El usuario IAM de Vercel necesita los permisos cognito-idp:ListUsers y cognito-idp:ListUsersInGroup para listar los usuarios de Cognito.'
          : message,
      });
    }
  }

  // ── PUT: Restablecer contraseña de un usuario existente en Cognito ──
  if (method === 'PUT') {
    const body = (typeof req.body === 'string' ? JSON.parse(req.body) : req.body) as {
      username?: string;
    } | null;

    const username = (body?.username ?? '').trim();
    if (!username) {
      return res.status(400).json({ message: 'Debes indicar el nombre de usuario.' });
    }

    const password = generateSecurePassword();
    try {
      await client.send(
        new AdminSetUserPasswordCommand({
          UserPoolId: userPoolId,
          Username: username,
          Password: password,
          Permanent: true,
        }),
      );
      return res.status(200).json({ username, password });
    } catch (err) {
      const message =
        err instanceof Error
          ? err.message
          : 'Error inesperado al restablecer la contraseña en AWS Cognito.';
      return res.status(502).json({ message });
    }
  }

  // ── POST: Crear un nuevo usuario en Cognito y asignarlo a su grupo ──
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
    return res
      .status(400)
      .json({ message: 'El nombre de usuario debe tener al menos 3 caracteres.' });
  }

  const password = generateSecurePassword();

  const baseAttributes: AttributeType[] = [
    { Name: 'email', Value: email },
    { Name: 'email_verified', Value: 'true' },
    ...(fullName ? [{ Name: 'name', Value: fullName }] : []),
    ...(role === 'DRIVER' && entityId ? [{ Name: 'custom:driver_id', Value: entityId }] : []),
  ];

  const userAttributes: AttributeType[] = [
    ...baseAttributes,
    ...(role === 'MAINTENANCE_TECHNICIAN' && entityId
      ? [{ Name: 'custom:technician_id', Value: entityId }]
      : []),
  ];

  try {
    try {
      await client.send(
        new AdminCreateUserCommand({
          UserPoolId: userPoolId,
          Username: username,
          MessageAction: 'SUPPRESS',
          UserAttributes: userAttributes,
        }),
      );
    } catch (createErr) {
      const errMsg = createErr instanceof Error ? createErr.message : '';
      if (
        role === 'MAINTENANCE_TECHNICIAN' &&
        entityId &&
        errMsg.toLowerCase().includes('custom:technician_id')
      ) {
        await client.send(
          new AdminCreateUserCommand({
            UserPoolId: userPoolId,
            Username: username,
            MessageAction: 'SUPPRESS',
            UserAttributes: baseAttributes,
          }),
        );
      } else {
        throw createErr;
      }
    }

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
