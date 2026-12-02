import { useEffect, useState, type FormEvent } from 'react';
import { api } from '../api/client';
import type { RolUsuario, Usuario } from '../types/cms';

interface UsuariosTabProps {
  usuarioActual: Usuario;
}

export function UsuariosTab({ usuarioActual }: UsuariosTabProps) {
  const [usuarios, setUsuarios] = useState<Usuario[]>([]);
  const [email, setEmail] = useState<string>('');
  const [nombre, setNombre] = useState<string>('');
  const [password, setPassword] = useState<string>('');
  const [rol, setRol] = useState<RolUsuario>('USUARIO');
  const [error, setError] = useState<string>('');
  const [mensaje, setMensaje] = useState<string>('');

  async function cargar() {
    setError('');
    try {
      setUsuarios(await api.listarUsuarios());
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Error al listar usuarios.');
    }
  }

  useEffect(() => {
    cargar();
  }, []);

  async function crear(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError('');
    setMensaje('');
    try {
      await api.crearUsuario({ email: email.trim(), nombre: nombre.trim(), password, rol });
      setEmail('');
      setNombre('');
      setPassword('');
      setRol('USUARIO');
      setMensaje('Usuario creado correctamente.');
      await cargar();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Error al crear usuario.');
    }
  }

  async function alternarActivo(u: Usuario) {
    setError('');
    setMensaje('');
    try {
      await api.actualizarUsuario(u.usuario_id, { activo: !u.activo });
      setMensaje(`Usuario ${u.email} ${!u.activo ? 'activado' : 'desactivado'} con efecto inmediato (Regla R2).`);
      await cargar();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Error al actualizar usuario.');
    }
  }

  async function cambiarRol(u: Usuario) {
    const nuevoRol: RolUsuario = u.rol === 'ADMINISTRADOR' ? 'USUARIO' : 'ADMINISTRADOR';
    setError('');
    setMensaje('');
    try {
      await api.actualizarUsuario(u.usuario_id, { rol: nuevoRol });
      setMensaje(`Rol de ${u.email} actualizado a ${nuevoRol}.`);
      await cargar();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Error al cambiar rol.');
    }
  }

  return (
    <div>
      <div className="page-header">
        <div>
          <h1>Usuarios y Roles</h1>
          <p>Los cambios de rol y desactivaciones surten efecto de inmediato en el backend (Regla R2).</p>
        </div>
      </div>

      {error && <div className="alert alert-error">{error}</div>}
      {mensaje && <div className="alert alert-success">{mensaje}</div>}

      <div className="panel-card">
        <h2 style={{ marginBottom: 14 }}>Nuevo usuario</h2>
        <form onSubmit={crear} className="form-grid" style={{ alignItems: 'end' }}>
          <div className="field" style={{ marginBottom: 0 }}>
            <label>Nombre</label>
            <input required minLength={2} value={nombre} onChange={(e) => setNombre(e.target.value)} />
          </div>
          <div className="field" style={{ marginBottom: 0 }}>
            <label>Correo</label>
            <input required type="email" value={email} onChange={(e) => setEmail(e.target.value)} />
          </div>
          <div className="field" style={{ marginBottom: 0 }}>
            <label>Contraseña (mín. 8)</label>
            <input required minLength={8} type="password" value={password} onChange={(e) => setPassword(e.target.value)} />
          </div>
          <div className="field" style={{ marginBottom: 0 }}>
            <label>Rol</label>
            <select value={rol} onChange={(e) => setRol(e.target.value as RolUsuario)}>
              <option value="USUARIO">USUARIO (Redactor)</option>
              <option value="ADMINISTRADOR">ADMINISTRADOR</option>
            </select>
          </div>
          <button type="submit" className="btn btn-primary">Crear usuario</button>
        </form>
      </div>

      <div className="panel-card">
        <div className="table-wrap">
          <table>
            <thead>
              <tr>
                <th>ID</th>
                <th>Nombre y Correo</th>
                <th>Rol</th>
                <th>Estado</th>
                <th>Acciones</th>
              </tr>
            </thead>
            <tbody>
              {usuarios.map((u) => (
                <tr key={u.usuario_id}>
                  <td>#{u.usuario_id}</td>
                  <td>
                    <strong>{u.nombre}</strong>
                    <div style={{ fontSize: '0.8rem', color: 'var(--muted)' }}>{u.email}</div>
                  </td>
                  <td>
                    <span className={`badge ${u.rol === 'ADMINISTRADOR' ? 'badge-purple' : 'badge-gray'}`}>
                      {u.rol}
                    </span>
                  </td>
                  <td>
                    <span className={`badge ${u.activo ? 'badge-green' : 'badge-red'}`}>
                      {u.activo ? 'ACTIVO' : 'INACTIVO'}
                    </span>
                  </td>
                  <td>
                    {u.usuario_id === usuarioActual.usuario_id ? (
                      <span style={{ color: 'var(--muted)', fontSize: '0.8rem' }}>Sesión actual</span>
                    ) : (
                      <div className="btn-row">
                        <button className="btn btn-secondary btn-sm" onClick={() => cambiarRol(u)}>
                          Cambiar rol
                        </button>
                        <button className="btn btn-danger btn-sm" onClick={() => alternarActivo(u)}>
                          {u.activo ? 'Desactivar' : 'Activar'}
                        </button>
                      </div>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
