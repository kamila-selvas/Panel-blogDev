import { useEffect, useState } from 'react';
import { api } from '../api/client';
import type { MetricasResponse, Sitio } from '../types/cms';

interface MetricasTabProps {
  sitioActivo: Sitio | null;
}

export function MetricasTab({ sitioActivo }: MetricasTabProps) {
  const [fechaInicio, setFechaInicio] = useState<string>('');
  const [fechaFin, setFechaFin] = useState<string>('');
  const [respuesta, setRespuesta] = useState<MetricasResponse | null>(null);
  const [cargando, setCargando] = useState<boolean>(false);
  const [error, setError] = useState<string>('');

  async function cargar() {
    if (!sitioActivo) return;
    setCargando(true);
    setError('');
    try {
      const res = await api.obtenerMetricas(sitioActivo.sitio_id, {
        fechaInicio: fechaInicio || undefined,
        fechaFin: fechaFin || undefined
      });
      setRespuesta(res);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Error al consultar métricas.');
    } finally {
      setCargando(false);
    }
  }

  useEffect(() => {
    cargar();
  }, [sitioActivo?.sitio_id]);

  const datos = respuesta?.datos;
  const sc = datos?.search_console;

  return (
    <div>
      <div className="page-header">
        <div>
          <h1>Métricas (API 3 · GraphQL)</h1>
          <p>Analítica del sitio <strong>{sitioActivo?.nombre}</strong> consultada vía API 1 → API 3.</p>
        </div>
      </div>

      <div className="panel-card">
        <div className="form-grid" style={{ alignItems: 'end' }}>
          <div className="field" style={{ marginBottom: 0 }}>
            <label>Fecha inicio</label>
            <input type="date" value={fechaInicio} onChange={(e) => setFechaInicio(e.target.value)} />
          </div>
          <div className="field" style={{ marginBottom: 0 }}>
            <label>Fecha fin</label>
            <input type="date" value={fechaFin} onChange={(e) => setFechaFin(e.target.value)} />
          </div>
          <button className="btn btn-primary" onClick={cargar} disabled={cargando}>
            {cargando ? 'Consultando…' : 'Consultar métricas'}
          </button>
        </div>
      </div>

      {error && <div className="alert alert-error">{error}</div>}

      {respuesta && !datos && (
        <div className={`alert ${respuesta.disponible ? 'alert-info' : 'alert-error'}`}>
          <strong>{respuesta.disponible ? 'Sin datos registrados (Regla 8):' : 'API 3 no disponible:'}</strong>{' '}
          {respuesta.mensaje}
        </div>
      )}

      {datos && (
        <>
          <div className="kpi-grid">
            <div className="kpi-card">
              <div className="kpi-label">Visitas totales</div>
              <div className="kpi-value">{datos.visitas_totales ?? '—'}</div>
            </div>
            <div className="kpi-card">
              <div className="kpi-label">Usuarios únicos</div>
              <div className="kpi-value">{datos.usuarios_unicos ?? '—'}</div>
            </div>
            <div className="kpi-card">
              <div className="kpi-label">Páginas vistas</div>
              <div className="kpi-value">{datos.paginas_vistas ?? '—'}</div>
            </div>
            <div className="kpi-card">
              <div className="kpi-label">Tiempo promedio</div>
              <div className="kpi-value">
                {datos.tiempo_promedio_segundos != null ? `${datos.tiempo_promedio_segundos}s` : '—'}
              </div>
            </div>
            <div className="kpi-card">
              <div className="kpi-label">Tasa de rebote</div>
              <div className="kpi-value">
                {datos.tasa_rebote != null ? `${(datos.tasa_rebote * 100).toFixed(1)}%` : '—'}
              </div>
            </div>
            <div className="kpi-card">
              <div className="kpi-label">Fuente principal</div>
              <div className="kpi-value" style={{ fontSize: '1.25rem' }}>
                {datos.fuente_trafico_principal || '—'}
              </div>
            </div>
          </div>

          <div className="panel-card">
            <h2 style={{ marginBottom: 12 }}>Google Search Console</h2>
            {sc ? (
              <div className="kpi-grid" style={{ marginBottom: 0 }}>
                <div className="kpi-card">
                  <div className="kpi-label">Impresiones</div>
                  <div className="kpi-value">{sc.impresiones ?? '—'}</div>
                </div>
                <div className="kpi-card">
                  <div className="kpi-label">Clics</div>
                  <div className="kpi-value">{sc.clics ?? '—'}</div>
                </div>
                <div className="kpi-card">
                  <div className="kpi-label">CTR</div>
                  <div className="kpi-value">{sc.ctr != null ? `${(sc.ctr * 100).toFixed(2)}%` : '—'}</div>
                </div>
                <div className="kpi-card">
                  <div className="kpi-label">Posición media</div>
                  <div className="kpi-value">{sc.posicion_media ?? '—'}</div>
                </div>
              </div>
            ) : (
              <p style={{ color: 'var(--muted)', margin: 0 }}>
                No hay registros de Search Console para este sitio en el rango consultado.
              </p>
            )}
          </div>
        </>
      )}
    </div>
  );
}
