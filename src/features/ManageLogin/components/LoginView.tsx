import { FiEye, FiEyeOff, FiLock } from 'react-icons/fi';
import { AlertBanner } from '../../../shared/components/AlertBanner';
import { Button } from '../../../shared/components/Button';
import { CustomSelect } from '../../../shared/components/CustomSelect';
import { FleetOpsLogo } from '../../../shared/components/FleetOpsLogo';
import { Input } from '../../../shared/components/Input';
import { useLoginForm } from '../hooks/useLoginForm';
import '../styles/login.css';

export function LoginView() {
  const {
    presets,
    selectedPresetKey,
    username,
    setUsername,
    password,
    setPassword,
    showPassword,
    toggleShowPassword,
    fieldErrors,
    submitError,
    submitting,
    applyPreset,
    handleSubmit,
  } = useLoginForm();

  const presetOptions = presets.map((p) => ({
    value: p.key,
    label: p.label,
    description: p.note,
  }));

  return (
    <div className="grid min-h-screen grid-cols-1 bg-white lg:grid-cols-12">
      {/* Panel institucional izquierdo */}
      <section className="login-split-brand flex flex-col justify-between px-5 py-7 text-slate-200 sm:px-8 sm:py-9 lg:col-span-5 lg:px-12 lg:py-12">
        <img
          src="/images/login-fleet-hero.jpg"
          alt="Centro logístico de flota corporativa FleetCorp"
          width={1376}
          height={1032}
          className="pointer-events-none absolute inset-0 h-full w-full object-cover object-center"
        />
        <div className="login-split-overlay pointer-events-none absolute inset-0" aria-hidden="true" />

        <div className="relative z-10 flex items-center gap-3">
          <FleetOpsLogo className="h-9 w-9 shrink-0" />
          <div>
            <p className="text-base font-semibold tracking-tight text-white" translate="no">
              FleetOps
            </p>
            <p className="text-xs text-slate-300" translate="no">
              FleetCorp S.A.
            </p>
          </div>
        </div>

        <div className="relative z-10 my-5 space-y-2.5 lg:my-10 lg:space-y-4">
          <h1 className="text-xl font-semibold leading-snug tracking-tight text-white">
            Gestión centralizada de flotas corporativas
          </h1>
          <p className="max-w-sm text-sm leading-relaxed text-slate-200">
            Control de vehículos, conductores, documentación legal, asignaciones, telemetría,
            combustible, mantenimiento y reportes operativos bajo acceso por roles.
          </p>
        </div>

        <div className="relative z-10 grid grid-cols-3 gap-4 border-t border-slate-700/80 pt-6 text-xs">
          <div>
            <p className="font-semibold text-white tabular-nums">250+</p>
            <p className="mt-0.5 text-slate-300">Vehículos</p>
          </div>
          <div>
            <p className="font-semibold text-white tabular-nums">10</p>
            <p className="mt-0.5 text-slate-300">Módulos operativos</p>
          </div>
          <div>
            <p className="font-semibold text-white">Acceso seguro</p>
            <p className="mt-0.5 text-slate-300">Control por roles</p>
          </div>
        </div>
      </section>

      {/* Formulario de acceso */}
      <section className="flex items-center justify-center bg-[#F8FAFC] px-4 py-8 sm:px-6 lg:col-span-7 lg:py-10">
        <div className="fleet-fade-in w-full max-w-md rounded-lg border border-slate-200 bg-white p-5 sm:p-7">
          <div className="mb-6">
            <h2 className="text-lg font-semibold tracking-tight text-slate-900">Iniciar sesión</h2>
            <p className="mt-1 text-xs text-slate-500">
              Ingresa tus credenciales corporativas para acceder según tu rol asignado.
            </p>
          </div>

          <div className="mb-5 border-b border-slate-100 pb-5">
            <CustomSelect
              label="Acceso rápido por perfil de prueba"
              value={selectedPresetKey}
              options={presetOptions}
              onChange={applyPreset}
              placeholder="Seleccionar perfil de prueba…"
              hint="Los permisos se asignan automáticamente según tu perfil corporativo."
            />
          </div>

          {submitError ? (
            <AlertBanner variant="error" message={submitError} className="mb-4" />
          ) : null}

          <form onSubmit={handleSubmit} noValidate className="space-y-4">
            <Input
              label="Usuario corporativo"
              name="username"
              autoComplete="username"
              spellCheck={false}
              placeholder="Ej. admin1, driver1, tech1…"
              value={username}
              onChange={(e) => setUsername(e.target.value)}
              error={fieldErrors.username}
              required
            />

            <div className="relative">
              <Input
                label="Contraseña"
                name="password"
                type={showPassword ? 'text' : 'password'}
                autoComplete="current-password"
                placeholder="Ingresa tu contraseña…"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                error={fieldErrors.password}
                className="pr-10"
                required
              />
              <button
                type="button"
                onClick={toggleShowPassword}
                aria-label={showPassword ? 'Ocultar contraseña' : 'Mostrar contraseña'}
                className="absolute top-[27px] right-2 rounded p-1.5 text-slate-400 transition-colors hover:text-slate-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-700 cursor-pointer"
              >
                {showPassword ? (
                  <FiEyeOff className="h-4 w-4" aria-hidden="true" />
                ) : (
                  <FiEye className="h-4 w-4" aria-hidden="true" />
                )}
              </button>
            </div>

            <Button
              type="submit"
              loading={submitting}
              className="w-full"
              icon={<FiLock className="h-3.5 w-3.5" />}
            >
              {submitting ? 'Verificando credenciales…' : 'Ingresar a FleetOps'}
            </Button>
          </form>

          <p className="mt-5 border-t border-slate-100 pt-4 text-xs text-slate-500">
            Acceso corporativo protegido. Si tu sesión expira por inactividad, se solicitará un nuevo
            ingreso.
          </p>
        </div>
      </section>
    </div>
  );
}
