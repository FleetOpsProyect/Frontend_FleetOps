import { AppRouter } from './router/AppRouter';
import { ToastContainer } from './shared/components/ToastContainer';
import { AuthProvider } from './shared/context/AuthContext';
import { ToastProvider } from './shared/context/ToastContext';

export function App() {
  return (
    <ToastProvider>
      <AuthProvider>
        <AppRouter />
        <ToastContainer />
      </AuthProvider>
    </ToastProvider>
  );
}

export default App;
