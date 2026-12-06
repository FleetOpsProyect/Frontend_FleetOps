import { Link } from 'react-router-dom';
import { FiArrowLeft } from 'react-icons/fi';
import { useAuth } from '../shared/context/AuthContext';
import { getHomeRouteForRole } from '../shared/utils/roles';

export function NotFoundPage() {
  const { session } = useAuth();
  const target = session ? getHomeRouteForRole(session.role) : '/login';

  return (
    <div className="flex min-h-screen flex-col items-center justify-center bg-[#F8FAFC] px-6 text-center">
      <p className="text-xs font-semibold uppercase tracking-wider text-slate-400">Error 404</p>
      <h1 className="mt-1 text-lg font-semibold text-slate-900">Página no encontrada</h1>
      <p className="mt-1.5 max-w-sm text-xs text-slate-500">
        La ruta solicitada no existe o no está habilitada para tu perfil actual.
      </p>
      <Link
        to={target}
        className="mt-5 inline-flex items-center gap-2 rounded-md border border-slate-300 bg-white px-3.5 py-2 text-xs font-medium text-slate-800 transition-colors hover:bg-slate-50"
      >
        <FiArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
        <span>Volver al inicio</span>
      </Link>
    </div>
  );
}
