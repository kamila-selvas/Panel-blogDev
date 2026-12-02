import { useEffect, useState, type FormEvent } from 'react';
import { api } from '../api/client';
import type { Categoria, Sitio, Usuario } from '../types/cms';

function slugificar(texto: string): string {
  return texto
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
}

interface CategoriasTabProps {
  sitioActivo: Sitio | null;
  usuario: Usuario;
}

export function CategoriasTab({ sitioActivo, usuario }: CategoriasTabProps) {
  const esAdmin = usuario.rol === 'ADMINISTRADOR';
  const [categorias, setCategorias] = useState<Categoria[]>([]);
  const [nombre, setNombre] = useState<string>('');
  const [slug, setSlug] = useState<string>('');
  const [error, setError] = useState<string>('');
  const [mensaje, setMensaje] = useState<string>('');

  async function cargar() {
    if (!sitioActivo) return;
    setError('');
    try {
      setCategorias(await api.listarCategorias(sitioActivo.sitio_id));
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Error al cargar categorías.');
    }
  }

  useEffect(() => {
    cargar();
  }, [sitioActivo?.sitio_id]);

  async function crear(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (!sitioActivo) return;
    setError('');
    setMensaje('');
    try {
      await api.crearCategoria(sitioActivo.sitio_id, { nombre: nombre.trim(), slug: slug.trim() });
      setNombre('');
      setSlug('');
      setMensaje('Categoría creada correctamente.');
      await cargar();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Error al crear categoría.');
    }
  }

  async function eliminar(id: number) {
    if (!window.confirm('¿Eliminar esta categoría?')) return;
    setError('');
    setMensaje('');
    try {
      await api.eliminarCategoria(id);
      setMensaje('Categoría eliminada.');
      await cargar();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Error al eliminar categoría.');
    }
  }

  return (
    <div>
      <div className="page-header">
        <div>
          <h1>Categorías</h1>
          <p>Sitio activo: <strong>{sitioActivo?.nombre}</strong> (Regla R1: cada categoría pertenece solo a su sitio).</p>
        </div>
      </div>

      {error && <div className="alert alert-error">{error}</div>}
      {mensaje && <div className="alert alert-success">{mensaje}</div>}

      {esAdmin && (
        <div className="panel-card">
          <h2 style={{ marginBottom: 14 }}>Nueva categoría</h2>
          <form onSubmit={crear} className="form-grid" style={{ alignItems: 'end' }}>
            <div className="field" style={{ marginBottom: 0 }}>
              <label>Nombre</label>
              <input
                required
                value={nombre}
                onChange={(e) => {
                  setNombre(e.target.value);
                  setSlug(slugificar(e.target.value));
                }}
                placeholder="Ej. Estructura de Datos"
              />
            </div>
            <div className="field" style={{ marginBottom: 0 }}>
              <label>Slug</label>
              <input
                required
                value={slug}
                onChange={(e) => setSlug(e.target.value)}
                placeholder="estructura-de-datos"
              />
            </div>
            <button type="submit" className="btn btn-primary">Crear categoría</button>
          </form>
        </div>
      )}

      <div className="panel-card">
        {categorias.length === 0 ? (
          <p style={{ color: 'var(--muted)' }}>Este sitio aún no tiene categorías registradas.</p>
        ) : (
          <div className="table-wrap">
            <table>
              <thead>
                <tr>
                  <th>ID</th>
                  <th>Nombre</th>
                  <th>Slug</th>
                  {esAdmin && <th>Acciones</th>}
                </tr>
              </thead>
              <tbody>
                {categorias.map((c) => (
                  <tr key={c.categoria_id}>
                    <td>#{c.categoria_id}</td>
                    <td><strong>{c.nombre}</strong></td>
                    <td style={{ fontFamily: 'var(--font-mono)', fontSize: '0.84rem' }}>{c.slug}</td>
                    {esAdmin && (
                      <td>
                        <button className="btn btn-danger btn-sm" onClick={() => eliminar(c.categoria_id)}>
                          Eliminar
                        </button>
                      </td>
                    )}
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
