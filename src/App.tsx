import { useEffect, useState } from 'react';
import { api, getAuthToken, setAuthToken, setOnUnauthorized } from './api/client';
import type { Plantilla, Sitio, Usuario } from './types/cms';
import { LoginView } from './components/LoginView';
import { PublicacionesTab } from './components/PublicacionesTab';
import { CategoriasTab } from './components/CategoriasTab';
import { SitiosTab } from './components/SitiosTab';
import { DesplieguesTab } from './components/DesplieguesTab';
import { MetricasTab } from './components/MetricasTab';
import { UsuariosTab } from './components/UsuariosTab';

type TabId = 'publicaciones' | 'categorias' | 'sitios' | 'despliegues' | 'metricas' | 'usuarios';

export default function App() {
  const [usuario, setUsuario] = useState<Usuario | null>(null);
  const [verificandoSesion, setVerificandoSesion] = useState<boolean>(true);
  const [avisoSesion, setAvisoSesion] = useState<string>('');

  const [sitios, setSitios] = useState<Sitio[]>([]);
  const [sitioIdActivo, setSitioIdActivo] = useState<number | null>(null);
  const [plantillas, setPlantillas] = useState<Plantilla[]>([]);
  const [tab, setTab] = useState<TabId>('publicaciones');

  useEffect(() => {
    setOnUnauthorized((_codigo, mensaje) => {
      setAuthToken('');
      setUsuario(null);
      setAvisoSesion(mensaje || 'Tu sesión expiró o fue revocada. Inicia sesión nuevamente.');
    });

    async function restaurar() {
      if (!getAuthToken()) {
        setVerificandoSesion(false);
        return;
      }
      try {
        const perfil = await api.me();
        setUsuario(perfil);
      } catch {
        setAuthToken('');
      } finally {
        setVerificandoSesion(false);
      }
    }
    restaurar();
  }, []);

  async function cargarCatalogosBase() {
    try {
      const [listaSitios, listaPlantillas] = await Promise.all([
        api.listarSitios(),
        api.listarPlantillas()
      ]);
      setSitios(listaSitios);
      setPlantillas(listaPlantillas);
      if (listaSitios.length > 0 && !listaSitios.some((s) => s.sitio_id === sitioIdActivo)) {
        setSitioIdActivo(listaSitios[0].sitio_id);
      }
    } catch {
      // Manejado por estado de sesión si expiró
    }
  }

  useEffect(() => {
    if (usuario) {
      cargarCatalogosBase();
    }
  }, [usuario?.usuario_id]);

  async function cerrarSesion() {
    try {
      await api.logout();
    } catch {
      // Ignorar errores de red al cerrar
    } finally {
      setAuthToken('');
      setUsuario(null);
      setTab('publicaciones');
      setAvisoSesion('Sesión cerrada correctamente (token revocado en API 1).');
    }
  }

  if (verificandoSesion) {
    return (
      <div className="login-shell">
        <p style={{ color: 'var(--muted)' }}>Verificando sesión…</p>
      </div>
    );
  }

  if (!usuario) {
    return (
      <LoginView
        avisoSesion={avisoSesion}
        onLoginSuccess={(perfil) => {
          setAvisoSesion('');
          setUsuario(perfil);
        }}
      />
    );
  }

  const esAdmin = usuario.rol === 'ADMINISTRADOR';
  const sitioActivo = sitios.find((s) => s.sitio_id === sitioIdActivo) || sitios[0] || null;

  const menuItems: Array<{ id: TabId; label: string }> = [
    { id: 'publicaciones', label: 'Publicaciones' },
    { id: 'categorias', label: 'Categorías' },
    { id: 'sitios', label: 'Sitios' },
    ...(esAdmin
      ? ([
          { id: 'despliegues', label: 'Despliegues (API 2)' },
          { id: 'metricas', label: 'Métricas (API 3)' },
          { id: 'usuarios', label: 'Usuarios' }
        ] as Array<{ id: TabId; label: string }>)
      : [])
  ];

  return (
    <div className="app-shell">
      <aside className="sidebar">
        <div className="sidebar-brand">
          <h2>CMS Propio</h2>
          <small>Panel Editorial · Kamila Selvas</small>
        </div>

        <div className="site-picker">
          <label htmlFor="sitio-select">Sitio activo</label>
          <select
            id="sitio-select"
            value={sitioActivo?.sitio_id || ''}
            onChange={(e) => setSitioIdActivo(Number(e.target.value))}
          >
            {sitios.map((s) => (
              <option key={s.sitio_id} value={s.sitio_id}>
                {s.nombre}
              </option>
            ))}
          </select>
        </div>

        <nav className="nav-menu" aria-label="Menú del panel">
          {menuItems.map((item) => (
            <button
              key={item.id}
              type="button"
              className={`nav-item ${tab === item.id ? 'active' : ''}`}
              onClick={() => setTab(item.id)}
            >
              {item.label}
            </button>
          ))}
        </nav>

        <div className="sidebar-user">
          <div className="user-name">{usuario.nombre}</div>
          <div className="user-email">{usuario.email}</div>
          <div>
            <span className={`badge ${esAdmin ? 'badge-purple' : 'badge-gray'}`}>{usuario.rol}</span>
          </div>
          <button type="button" className="btn btn-secondary btn-sm" onClick={cerrarSesion}>
            Cerrar sesión
          </button>
        </div>
      </aside>

      <main className="main-area">
        {tab === 'publicaciones' && (
          <PublicacionesTab sitioActivo={sitioActivo} usuario={usuario} plantillas={plantillas} />
        )}
        {tab === 'categorias' && <CategoriasTab sitioActivo={sitioActivo} usuario={usuario} />}
        {tab === 'sitios' && (
          <SitiosTab sitios={sitios} usuario={usuario} onRecargarSitios={cargarCatalogosBase} />
        )}
        {tab === 'despliegues' && esAdmin && <DesplieguesTab sitioActivo={sitioActivo} />}
        {tab === 'metricas' && esAdmin && <MetricasTab sitioActivo={sitioActivo} />}
        {tab === 'usuarios' && esAdmin && <UsuariosTab usuarioActual={usuario} />}
      </main>
    </div>
  );
}
