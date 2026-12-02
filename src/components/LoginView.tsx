import { useState, type FormEvent } from 'react';
import { api, setAuthToken } from '../api/client';
import type { Usuario } from '../types/cms';

interface LoginViewProps {
  onLoginSuccess: (perfil: Usuario) => void;
  avisoSesion: string;
}

export function LoginView({ onLoginSuccess, avisoSesion }: LoginViewProps) {
  const [email, setEmail] = useState<string>('admin@blogdev.com');
  const [password, setPassword] = useState<string>('Admin123456!');
  const [cargando, setCargando] = useState<boolean>(false);
  const [error, setError] = useState<string>('');

  async function manejarSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError('');
    setCargando(true);
    try {
      const resp = await api.login(email.trim(), password);
      setAuthToken(resp.token_acceso);
      const perfil = await api.me();
      onLoginSuccess(perfil);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'No fue posible iniciar sesión.');
    } finally {
      setCargando(false);
    }
  }

  return (
    <div className="login-shell">
      <div className="login-card">
        <span className="badge badge-purple" style={{ marginBottom: 12 }}>CMS Propio · API 1</span>
        <h1>Iniciar sesión</h1>
        <p className="subtitle">Administra tus sitios estáticos sin editar HTML manualmente.</p>

        {avisoSesion && <div className="alert alert-info">{avisoSesion}</div>}
        {error && <div className="alert alert-error">{error}</div>}

        <form onSubmit={manejarSubmit}>
          <div className="field">
            <label htmlFor="email">Correo electrónico</label>
            <input
              id="email"
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="admin@blogdev.com"
            />
          </div>

          <div className="field">
            <label htmlFor="password">Contraseña</label>
            <input
              id="password"
              type="password"
              required
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="••••••••"
            />
          </div>

          <button type="submit" className="btn btn-primary" style={{ width: '100%' }} disabled={cargando}>
            {cargando ? 'Verificando…' : 'Entrar al panel'}
          </button>
        </form>

        <div style={{ marginTop: 20, paddingTop: 14, borderTop: '1px solid var(--border)', fontSize: '0.8rem', color: 'var(--muted)' }}>
          <div><strong>Admin por defecto:</strong> admin@blogdev.com / Admin123456!</div>
          <div><strong>Redactor (USUARIO):</strong> redactor@blogdev.com / Redactor123456!</div>
        </div>
      </div>
    </div>
  );
}
