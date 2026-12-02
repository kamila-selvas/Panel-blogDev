import { useEffect, useState } from 'react';
import { api } from '../api/client';
import type { Despliegue, EstadoDespliegue, Sitio } from '../types/cms';

function badgeEstadoDespliegue(estado: EstadoDespliegue): string {
  if (estado === 'COMPLETADO') return 'badge badge-green';
  if (estado === 'FALLIDO') return 'badge badge-red';
  if (estado === 'EN_PROCESO') return 'badge badge-purple';
  return 'badge badge-amber';
}

interface DesplieguesTabProps {
  sitioActivo: Sitio | null;
}

export function DesplieguesTab({ sitioActivo }: DesplieguesTabProps) {
  const [despliegues, setDespliegues] = useState<Despliegue[]>([]);
  const [cargando, setCargando] = useState<boolean>(false);
  const [solicitando, setSolicitando] = useState<boolean>(false);
  const [error, setError] = useState<string>('');
  const [mensaje, setMensaje] = useState<string>('');

  async function cargar() {
    if (!sitioActivo) return;
    setCargando(true);
    setError('');
    try {
      const lista = await api.listarDespliegues(sitioActivo.sitio_id);
      setDespliegues(lista);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Error al cargar despliegues.');
    } finally {
      setCargando(false);
    }
  }

  useEffect(() => {
    cargar();
  }, [sitioActivo?.sitio_id]);

  useEffect(() => {
    const pendientes = despliegues.some((d) => d.estado === 'SOLICITADO' || d.estado === 'EN_PROCESO');
    if (!pendientes) return;
    const timer = setInterval(cargar, 2500);
    return () => clearInterval(timer);
  }, [despliegues, sitioActivo?.sitio_id]);

  async function lanzarManual() {
    if (!sitioActivo) return;
    setSolicitando(true);
    setError('');
    setMensaje('');
    try {
      const dep = await api.solicitarDespliegueManual(sitioActivo.sitio_id);
      setMensaje(`Despliegue manual #${dep.despliegue_id} enviado a API 2 (Astro SSG).`);
      await cargar();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Error al solicitar despliegue.');
    } finally {
      setSolicitando(false);
    }
  }

  return (
    <div>
      <div className="page-header">
        <div>
          <h1>Despliegues (API 2 · Astro SSG)</h1>
          <p>Historial de compilaciones del sitio <strong>{sitioActivo?.nombre}</strong>.</p>
        </div>
        <div className="btn-row">
          <button className="btn btn-secondary" onClick={cargar} disabled={cargando}>
            Actualizar
          </button>
          <button className="btn btn-primary" onClick={lanzarManual} disabled={solicitando}>
            {solicitando ? 'Solicitando…' : 'Generar y Desplegar ahora'}
          </button>
        </div>
      </div>

      {error && <div className="alert alert-error">{error}</div>}
      {mensaje && <div className="alert alert-success">{mensaje}</div>}

      <div className="panel-card">
        {despliegues.length === 0 ? (
          <p style={{ color: 'var(--muted)' }}>
            Todavía no hay despliegues registrados para este sitio. Publica una entrada o lanza un despliegue manual.
          </p>
        ) : (
          <div className="table-wrap">
            <table>
              <thead>
                <tr>
                  <th>ID</th>
                  <th>Motivo</th>
                  <th>Estado</th>
                  <th>Resultado / Enlace</th>
                  <th>Fecha</th>
                </tr>
              </thead>
              <tbody>
                {despliegues.map((d) => (
                  <tr key={d.despliegue_id}>
                    <td>#{d.despliegue_id}</td>
                    <td>{d.motivo}</td>
                    <td><span className={badgeEstadoDespliegue(d.estado)}>{d.estado}</span></td>
                    <td>
                      {d.url_resultado ? (
                        <a href={d.url_resultado} target="_blank" rel="noopener noreferrer" className="btn btn-secondary btn-sm">
                          Abrir sitio generado ↗
                        </a>
                      ) : d.detalle_error ? (
                        <span style={{ color: 'var(--danger)', fontSize: '0.82rem' }}>{d.detalle_error}</span>
                      ) : (
                        <span style={{ color: 'var(--muted)', fontSize: '0.82rem' }}>Esperando callback de API 2…</span>
                      )}
                    </td>
                    <td style={{ fontSize: '0.82rem', color: 'var(--muted)' }}>
                      {new Date(d.created_at).toLocaleString('es-MX')}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
