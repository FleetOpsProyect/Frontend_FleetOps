import { useState, type FormEvent } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../../../shared/context/AuthContext';
import { useToast } from '../../../shared/context/ToastContext';
import { getHomeRouteForRole, getRoleLabel } from '../../../shared/utils/roles';
import { findPresetByKey, getAvailableRolePresets } from '../services/loginService';
import { validateLoginFields } from '../utils/loginValidation';

export function useLoginForm() {
  const { login } = useAuth();
  const toast = useToast();
  const navigate = useNavigate();

  const presets = getAvailableRolePresets();
  const [selectedPresetKey, setSelectedPresetKey] = useState<string>('');
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [fieldErrors, setFieldErrors] = useState<{ username?: string; password?: string }>({});
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const applyPreset = (key: string) => {
    setSelectedPresetKey(key);
    const preset = findPresetByKey(key);
    if (!preset) return;
    setUsername(preset.username);
    setPassword(preset.password);
    setFieldErrors({});
    setSubmitError(null);
  };

  const handleSubmit = async (event: FormEvent) => {
    event.preventDefault();
    const errors = validateLoginFields(username, password);
    setFieldErrors(errors);
    if (errors.username || errors.password) return;

    setSubmitting(true);
    setSubmitError(null);
    try {
      const session = await login(username, password);
      toast.success(
        `Sesión iniciada como ${session.username}`,
        `Perfil activo: ${getRoleLabel(session.role)}.`,
      );
      navigate(getHomeRouteForRole(session.role), { replace: true });
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'No fue posible iniciar sesión.';
      setSubmitError(msg);
    } finally {
      setSubmitting(false);
    }
  };

  return {
    presets,
    selectedPresetKey,
    username,
    setUsername,
    password,
    setPassword,
    showPassword,
    toggleShowPassword: () => setShowPassword((prev) => !prev),
    fieldErrors,
    submitError,
    submitting,
    applyPreset,
    handleSubmit,
  };
}
