import { useEffect, useState, type FormEvent } from 'react';
import { ApiError, api } from '../api/client';
import type {
  Categoria,
  EstadoPublicacion,
  Plantilla,
  Publicacion,
  PublicacionPreviewResponse,
  Sitio,
  Usuario
} from '../types/cms';

function badgeEstado(estado: EstadoPublicacion): string {
  if (estado === 'PUBLICADA') return 'badge badge-green';
  if (estado === 'ARCHIVADA') return 'badge badge-gray';
  return 'badge badge-amber';
}

function slugificar(texto: string): string {
  return texto
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
}

interface PublicacionFormState {
  titulo: string;
  slug: string;
  categoria_id: string;
  resumen: string;
  imagen_url: string;
  contenido: string;
}

const FORM_INICIAL: PublicacionFormState = {
  titulo: '',
  slug: '',
  categoria_id: '',
  resumen: '',
  imagen_url: '',
  contenido: '<p>Escribe aquí el contenido de tu publicación...</p>'
};

interface PublicacionesTabProps {
  sitioActivo: Sitio | null;
  usuario: Usuario;
  plantillas: Plantilla[];
  onDespliegueGenerado?: (despliegueId: number) => void;
}

export function PublicacionesTab({ sitioActivo, usuario, plantillas, onDespliegueGenerado }: PublicacionesTabProps) {
  const esAdmin = usuario.rol === 'ADMINISTRADOR';
  const [publicaciones, setPublicaciones] = useState<Publicacion[]>([]);
  const [categorias, setCategorias] = useState<Categoria[]>([]);
  const [filtroEstado, setFiltroEstado] = useState<'' | EstadoPublicacion>('');
  const [cargando, setCargando] = useState<boolean>(false);
  const [error, setError] = useState<string>('');
  const [mensaje, setMensaje] = useState<string>('');

  const [editandoId, setEditandoId] = useState<number | null>(null);
  const [mostrarForm, setMostrarForm] = useState<boolean>(false);
  const [form, setForm] = useState<PublicacionFormState>(FORM_INICIAL);

  const [previewData, setPreviewData] = useState<PublicacionPreviewResponse | null>(null);
  const [previewModo, setPreviewModo] = useState<'desktop' | 'mobile'>('desktop');

  const plantillaEstandar = plantillas.find((p) => p.nombre === 'Estándar') || plantillas[0];

  async function cargarDatos() {
    if (!sitioActivo) return;
    setCargando(true);
    setError('');
    try {
      const [pubs, cats] = await Promise.all([
        api.listarPublicaciones({
          sitioId: sitioActivo.sitio_id,
          estado: esAdmin && filtroEstado ? filtroEstado : undefined
        }),
        api.listarCategorias(sitioActivo.sitio_id)
      ]);
      setPublicaciones(pubs);
      setCategorias(cats);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Error al cargar publicaciones.');
    } finally {
      setCargando(false);
    }
  }

  useEffect(() => {
    setMostrarForm(false);
    setEditandoId(null);
    cargarDatos();
  }, [sitioActivo?.sitio_id, filtroEstado]);

  function abrirNuevo() {
    setEditandoId(null);
    setForm({
      ...FORM_INICIAL,
      categoria_id: categorias[0] ? String(categorias[0].categoria_id) : ''
    });
    setMostrarForm(true);
    setError('');
    setMensaje('');
  }

  function abrirEdicion(pub: Publicacion) {
    setEditandoId(pub.publicacion_id);
    setForm({
      titulo: pub.titulo || '',
      slug: pub.slug || '',
      categoria_id: pub.categoria_id ? String(pub.categoria_id) : '',
      resumen: pub.resumen || '',
      imagen_url: pub.imagen_url || '',
      contenido: pub.contenido || ''
    });
    setMostrarForm(true);
    setError('');
    setMensaje('');
  }

  function insertarEtiqueta(etiqueta: 'h2' | 'p' | 'strong' | 'code' | 'pre' | 'ul' | 'blockquote') {
    const snippets: Record<typeof etiqueta, string> = {
      h2: '\n<h2>Subtítulo de sección</h2>\n',
      p: '\n<p>Nuevo párrafo de texto.</p>\n',
      strong: '<strong>texto importante</strong>',
      code: '<code>codigo_inline()</code>',
      pre: '\n<pre><code>// Ejemplo de código\nconsole.log("Hola CMS");\n</code></pre>\n',
      ul: '\n<ul>\n  <li>Elemento 1</li>\n  <li>Elemento 2</li>\n</ul>\n',
      blockquote: '\n<blockquote>Nota o cita destacada.</blockquote>\n'
    };
    setForm((prev) => ({ ...prev, contenido: prev.contenido + snippets[etiqueta] }));
  }

  async function guardarPublicacion(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (!sitioActivo) return;
    setError('');
    setMensaje('');
    try {
      const payload = {
        titulo: form.titulo.trim(),
        slug: form.slug.trim(),
        categoria_id: form.categoria_id ? Number(form.categoria_id) : null,
        resumen: form.resumen.trim() || null,
        imagen_url: form.imagen_url.trim() || null,
        contenido: form.contenido
      };

      if (editandoId) {
        const res = await api.actualizarPublicacion(editandoId, payload);
        if (res.despliegue_id) {
          setMensaje(`Publicación actualizada. Se disparó el despliegue #${res.despliegue_id} en API 2.`);
          onDespliegueGenerado?.(res.despliegue_id);
        } else {
          setMensaje('Borrador guardado correctamente.');
        }
      } else {
        await api.crearPublicacion({
          ...payload,
          sitio_id: sitioActivo.sitio_id,
          plantilla_id: plantillaEstandar?.plantilla_id || null
        });
        setMensaje('Borrador creado correctamente.');
      }
      setMostrarForm(false);
      setEditandoId(null);
      await cargarDatos();
    } catch (err) {
      if (err instanceof ApiError && err.detalles.length) {
        setError(`${err.message} (${err.detalles.join(', ')})`);
      } else {
        setError(err instanceof Error ? err.message : 'Error al guardar publicación.');
      }
    }
  }

  async function verPrevisualizacion(id: number) {
    setError('');
    try {
      const data = await api.previsualizarPublicacion(id);
      setPreviewModo('desktop');
      setPreviewData(data);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Error al previsualizar.');
    }
  }

  async function publicar(id: number) {
    setError('');
    setMensaje('');
    try {
      const res = await api.publicarPublicacion(id);
      setMensaje(`¡Publicación publicada! Se inició el despliegue #${res.despliegue_id} con Astro en API 2.`);
      if (res.despliegue_id) onDespliegueGenerado?.(res.despliegue_id);
      await cargarDatos();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Error al publicar.');
    }
  }

  async function archivar(id: number) {
    const ok = window.confirm(
      '¿Seguro que deseas archivar esta publicación? El estado ARCHIVADA es terminal y no se puede restaurar (Regla R3).'
    );
    if (!ok) return;
    setError('');
    setMensaje('');
    try {
      const res = await api.archivarPublicacion(id);
      setMensaje(`Publicación archivada. Se inició el despliegue #${res.despliegue_id} para actualizar el sitio.`);
      if (res.despliegue_id) onDespliegueGenerado?.(res.despliegue_id);
      await cargarDatos();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Error al archivar.');
    }
  }

  async function eliminarBorrador(id: number) {
    if (!window.confirm('¿Eliminar físicamente este borrador?')) return;
    setError('');
    setMensaje('');
    try {
      await api.eliminarPublicacion(id);
      setMensaje('Borrador eliminado.');
      await cargarDatos();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Error al eliminar borrador.');
    }
  }

  const catNombre = (id: number | null) =>
    categorias.find((c) => c.categoria_id === id)?.nombre || 'Sin categoría';

  const estadosFiltro: Array<'' | EstadoPublicacion> = ['', 'BORRADOR', 'PUBLICADA', 'ARCHIVADA'];

  return (
    <div>
      <div className="page-header">
        <div>
          <h1>Publicaciones y Borradores</h1>
          <p>
            Sitio activo: <strong>{sitioActivo?.nombre}</strong> · Plantilla:{' '}
            <strong>{plantillaEstandar?.nombre || 'Estándar'}</strong>
            {!esAdmin && ' · Vista de redactor: solo tus propios borradores (Regla R2)'}
          </p>
        </div>
        <button className="btn btn-primary" onClick={abrirNuevo}>
          + Nuevo borrador
        </button>
      </div>

      {error && <div className="alert alert-error">{error}</div>}
      {mensaje && <div className="alert alert-success">{mensaje}</div>}

      {mostrarForm && (
        <div className="panel-card">
          <div className="page-header" style={{ marginBottom: 14 }}>
            <h2>{editandoId ? `Editar publicación #${editandoId}` : 'Crear nuevo borrador'}</h2>
            <button className="btn btn-secondary btn-sm" onClick={() => setMostrarForm(false)}>
              Cancelar
            </button>
          </div>
          <form onSubmit={guardarPublicacion}>
            <div className="form-grid">
              <div className="field">
                <label>Título *</label>
                <input
                  required
                  value={form.titulo}
                  onChange={(e) => {
                    const titulo = e.target.value;
                    setForm((prev) => ({
                      ...prev,
                      titulo,
                      slug: editandoId ? prev.slug : slugificar(titulo)
                    }));
                  }}
                  placeholder="Ej. Mi primera ruta: Android Basics with Compose"
                />
              </div>
              <div className="field">
                <label>Slug único por sitio *</label>
                <input
                  required
                  value={form.slug}
                  onChange={(e) => setForm((prev) => ({ ...prev, slug: e.target.value }))}
                  placeholder="mi-primera-ruta-android-basics-compose"
                />
              </div>
              <div className="field">
                <label>Categoría del sitio (Regla R1)</label>
                <select
                  value={form.categoria_id}
                  onChange={(e) => setForm((prev) => ({ ...prev, categoria_id: e.target.value }))}
                >
                  <option value="">-- Sin categoría (solo en borrador) --</option>
                  {categorias.map((c) => (
                    <option key={c.categoria_id} value={c.categoria_id}>
                      {c.nombre}
                    </option>
                  ))}
                </select>
              </div>
              <div className="field">
                <label>Plantilla (solo lectura)</label>
                <input value={plantillaEstandar?.nombre || 'Estándar'} disabled />
              </div>
            </div>

            <div className="form-grid">
              <div className="field">
                <label>Resumen / extracto SEO</label>
                <input
                  value={form.resumen}
                  onChange={(e) => setForm((prev) => ({ ...prev, resumen: e.target.value }))}
                  placeholder="Descripción breve para tarjetas y meta description"
                />
              </div>
              <div className="field">
                <label>URL de imagen destacada (opcional)</label>
                <input
                  value={form.imagen_url}
                  onChange={(e) => setForm((prev) => ({ ...prev, imagen_url: e.target.value }))}
                  placeholder="https://..."
                />
              </div>
            </div>

            <div className="field">
              <label>Contenido HTML (saneado automáticamente con nh3 en API 1)</label>
              <div className="editor-toolbar">
                <button type="button" onClick={() => insertarEtiqueta('h2')}>H2</button>
                <button type="button" onClick={() => insertarEtiqueta('p')}>Párrafo</button>
                <button type="button" onClick={() => insertarEtiqueta('strong')}>Negrita</button>
                <button type="button" onClick={() => insertarEtiqueta('code')}>Código</button>
                <button type="button" onClick={() => insertarEtiqueta('pre')}>Bloque código</button>
                <button type="button" onClick={() => insertarEtiqueta('ul')}>Lista</button>
                <button type="button" onClick={() => insertarEtiqueta('blockquote')}>Cita</button>
              </div>
              <textarea
                className="code-editor"
                value={form.contenido}
                onChange={(e) => setForm((prev) => ({ ...prev, contenido: e.target.value }))}
              />
            </div>

            <div className="btn-row">
              <button type="submit" className="btn btn-primary">
                {editandoId ? 'Guardar cambios' : 'Guardar borrador'}
              </button>
              <button type="button" className="btn btn-secondary" onClick={() => setMostrarForm(false)}>
                Cancelar
              </button>
            </div>
          </form>
        </div>
      )}

      <div className="panel-card">
        {esAdmin && (
          <div className="btn-row" style={{ marginBottom: 16 }}>
            <span style={{ fontSize: '0.84rem', color: 'var(--muted)' }}>Filtrar por estado:</span>
            {estadosFiltro.map((est) => (
              <button
                key={est || 'TODOS'}
                type="button"
                className={`btn btn-sm ${filtroEstado === est ? 'btn-primary' : 'btn-secondary'}`}
                onClick={() => setFiltroEstado(est)}
              >
                {est || 'Todos'}
              </button>
            ))}
          </div>
        )}

        {cargando ? (
          <p style={{ color: 'var(--muted)' }}>Cargando publicaciones…</p>
        ) : publicaciones.length === 0 ? (
          <p style={{ color: 'var(--muted)' }}>No hay publicaciones en este sitio con el filtro actual.</p>
        ) : (
          <div className="table-wrap">
            <table>
              <thead>
                <tr>
                  <th>Título y Slug</th>
                  <th>Categoría</th>
                  <th>Estado</th>
                  <th>Acciones</th>
                </tr>
              </thead>
              <tbody>
                {publicaciones.map((pub) => (
                  <tr key={pub.publicacion_id}>
                    <td>
                      <strong>{pub.titulo}</strong>
                      <div style={{ fontSize: '0.78rem', color: 'var(--muted)', fontFamily: 'var(--font-mono)' }}>
                        /{pub.slug}.html
                      </div>
                    </td>
                    <td>{catNombre(pub.categoria_id)}</td>
                    <td>
                      <span className={badgeEstado(pub.estado)}>{pub.estado}</span>
                    </td>
                    <td>
                      <div className="btn-row">
                        <button
                          className="btn btn-secondary btn-sm"
                          onClick={() => verPrevisualizacion(pub.publicacion_id)}
                        >
                          Previsualizar
                        </button>
                        {pub.estado !== 'ARCHIVADA' && (
                          <button className="btn btn-secondary btn-sm" onClick={() => abrirEdicion(pub)}>
                            Editar
                          </button>
                        )}
                        {esAdmin && pub.estado === 'BORRADOR' && (
                          <button className="btn btn-primary btn-sm" onClick={() => publicar(pub.publicacion_id)}>
                            Publicar
                          </button>
                        )}
                        {esAdmin && pub.estado === 'PUBLICADA' && (
                          <button className="btn btn-secondary btn-sm" onClick={() => archivar(pub.publicacion_id)}>
                            Archivar
                          </button>
                        )}
                        {esAdmin && pub.estado === 'BORRADOR' && (
                          <button className="btn btn-danger btn-sm" onClick={() => eliminarBorrador(pub.publicacion_id)}>
                            Eliminar
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {previewData && (
        <div className="modal-backdrop" onClick={() => setPreviewData(null)}>
          <div className="modal-box" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <div>
                <strong>Previsualización privada</strong>
                <span className="badge badge-purple" style={{ marginLeft: 8 }}>
                  {previewData.publicacion.estado}
                </span>
              </div>
              <div className="btn-row">
                <button
                  className={`btn btn-sm ${previewModo === 'desktop' ? 'btn-primary' : 'btn-secondary'}`}
                  onClick={() => setPreviewModo('desktop')}
                >
                  Escritorio
                </button>
                <button
                  className={`btn btn-sm ${previewModo === 'mobile' ? 'btn-primary' : 'btn-secondary'}`}
                  onClick={() => setPreviewModo('mobile')}
                >
                  Móvil (375px)
                </button>
                <button className="btn btn-secondary btn-sm" onClick={() => setPreviewData(null)}>
                  Cerrar
                </button>
              </div>
            </div>
            <div className="preview-frame-wrap">
              <iframe
                title="Previsualización privada"
                className="preview-iframe"
                style={{ width: previewModo === 'mobile' ? '375px' : '100%' }}
                sandbox=""
                srcDoc={previewData.html_preview}
              />
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
