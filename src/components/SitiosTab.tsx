import { useState, type FormEvent } from 'react';
import { api } from '../api/client';
import type { Sitio, Usuario } from '../types/cms';

interface SitiosTabProps {
  sitios: Sitio[];
  usuario: Usuario;
  onRecargarSitios: () => Promise<void>;
}

export function SitiosTab({ sitios, usuario, onRecargarSitios }: SitiosTabProps) {
  const esAdmin = usuario.rol === 'ADMINISTRADOR';
  const [nombre, setNombre] = useState<string>('');
  const [slug, setSlug] = useState<string>('');
  const [urlDestino, setUrlDestino] = useState<string>('');
  const [autora, setAutora] = useState<string>('Kamila Selvas');
  const [rolPerfil, setRolPerfil] = useState<string>(
    'Estudiante de Ingeniería en Tecnologías de la Información e Innovación Digital'
  );
  const [bio, setBio] = useState<string>(
    'En este espacio comparto cosas que voy aprendiendo en mis clases. Espero disfrutes de mi contenido.'
  );
  const [error, setError] = useState<string>('');
  const [mensaje, setMensaje] = useState<string>('');

  async function crear(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError('');
    setMensaje('');
    try {
      await api.crearSitio({
        nombre: nombre.trim(),
        slug: slug.trim().toLowerCase(),
        url_destino: urlDestino.trim() || null,
        configuracion: {
          autora: autora.trim(),
          rol: rolPerfil.trim(),
          bio: bio.trim(),
          color_acento: '#6E5B92'
        }
      });
      setNombre('');
      setSlug('');
      setUrlDestino('');
      setMensaje('Sitio creado correctamente.');
      await onRecargarSitios();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Error al crear sitio.');
    }
  }

  return (
    <div>
      <div className="page-header">
        <div>
          <h1>Sitios Web</h1>
          <p>Cada sitio mantiene sus categorías, publicaciones y despliegues totalmente aislados.</p>
        </div>
      </div>

      {error && <div className="alert alert-error">{error}</div>}
      {mensaje && <div className="alert alert-success">{mensaje}</div>}

      {esAdmin && (
        <div className="panel-card">
          <h2 style={{ marginBottom: 14 }}>Registrar nuevo sitio</h2>
          <form onSubmit={crear}>
            <div className="form-grid">
              <div className="field">
                <label>Nombre del sitio *</label>
                <input required value={nombre} onChange={(e) => setNombre(e.target.value)} placeholder="Ej. Portafolio Académico" />
              </div>
              <div className="field">
                <label>Slug único *</label>
                <input required value={slug} onChange={(e) => setSlug(e.target.value)} placeholder="portafolio-academico" />
              </div>
              <div className="field">
                <label>URL destino (GitHub Pages / Vercel)</label>
                <input value={urlDestino} onChange={(e) => setUrlDestino(e.target.value)} placeholder="https://kamila-selvas.github.io" />
              </div>
            </div>
            <div className="form-grid">
              <div className="field">
                <label>Autora / Titular</label>
                <input value={autora} onChange={(e) => setAutora(e.target.value)} />
              </div>
              <div className="field">
                <label>Rol / Subtítulo</label>
                <input value={rolPerfil} onChange={(e) => setRolPerfil(e.target.value)} />
              </div>
            </div>
            <div className="field">
              <label>Bio</label>
              <input value={bio} onChange={(e) => setBio(e.target.value)} />
            </div>
            <button type="submit" className="btn btn-primary">Crear sitio</button>
          </form>
        </div>
      )}

      <div className="panel-card">
        <div className="table-wrap">
          <table>
            <thead>
              <tr>
                <th>ID</th>
                <th>Nombre</th>
                <th>Slug</th>
                <th>URL Destino</th>
              </tr>
            </thead>
            <tbody>
              {sitios.map((s) => (
                <tr key={s.sitio_id}>
                  <td>#{s.sitio_id}</td>
                  <td><strong>{s.nombre}</strong></td>
                  <td style={{ fontFamily: 'var(--font-mono)', fontSize: '0.84rem' }}>{s.slug}</td>
                  <td>{s.url_destino || '—'}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
