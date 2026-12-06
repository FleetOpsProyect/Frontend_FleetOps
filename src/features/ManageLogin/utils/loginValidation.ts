export function validateLoginFields(username: string, password: string): {
  username?: string;
  password?: string;
} {
  const errors: { username?: string; password?: string } = {};
  if (!username.trim()) {
    errors.username = 'Ingresa tu usuario corporativo.';
  }
  if (!password) {
    errors.password = 'Ingresa tu contraseña.';
  }
  return errors;
}
