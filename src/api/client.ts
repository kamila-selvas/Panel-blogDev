/**
 * Cliente HTTP tipado del Panel Administrativo.
 * Regla de arquitectura: el panel habla ÚNICAMENTE con la API 1 (cms-core-api).
 * Nunca se comunica directamente con API 2 ni con API 3.
 */
import type {
  Categoria,
  CategoriaCreate,
  CategoriaUpdate,
  Despliegue,
  EstadoPublicacion,
  MetricasResponse,
  Plantilla,
  Publicacion,
  PublicacionCreate,
  PublicacionPreviewResponse,
  PublicacionUpdate,
  Sitio,
  SitioCreate,
  SitioUpdate,
  TokenResponse,
  Usuario,
  UsuarioCreate,
  UsuarioUpdate
} from '../types/cms';

const API_BASE = (import.meta.env.VITE_API1_URL || 'http://localhost:8000/api/v1').replace(/\/$/, '');

let authToken: string = sessionStorage.getItem('cms_token') || '';
let onUnauthorizedCb: ((codigo: string, mensaje: string) => void) | null = null;

export function setAuthToken(token: string): void {
  authToken = token || '';
  if (authToken) {
    sessionStorage.setItem('cms_token', authToken);
  } else {
    sessionStorage.removeItem('cms_token');
  }
}

export function getAuthToken(): string {
  return authToken;
}

export function setOnUnauthorized(cb: (codigo: string, mensaje: string) => void): void {
  onUnauthorizedCb = cb;
}

export class ApiError extends Error {
  status: number;
  codigo: string;
  detalles: string[];

  constructor(status: number, codigo: string, mensaje: string, detalles: string[] = []) {
    super(mensaje);
    this.name = 'ApiError';
    this.status = status;
    this.codigo = codigo;
    this.detalles = detalles;
  }
}

interface RequestOptions {
  method?: 'GET' | 'POST' | 'PATCH' | 'DELETE';
  body?: unknown;
  skipAuth?: boolean;
}

async function request<T>(path: string, { method = 'GET', body = null, skipAuth = false }: RequestOptions = {}): Promise<T> {
  const headers: Record<string, string> = {};
  if (body !== null) {
    headers['Content-Type'] = 'application/json';
  }
  if (!skipAuth && authToken) {
    headers.Authorization = `Bearer ${authToken}`;
  }

  let res: Response;
  try {
    res = await fetch(`${API_BASE}${path}`, {
      method,
      headers,
      body: body !== null ? JSON.stringify(body) : undefined
    });
  } catch {
    throw new ApiError(0, 'RED', `No se pudo conectar con la API 1 en ${API_BASE}. Verifica que esté encendida.`);
  }

  if (res.status === 204) {
    return null as T;
  }

  let json: { error?: { codigo?: string; mensaje?: string; detalles?: string[] } } | null = null;
  try {
    json = await res.json();
  } catch {
    json = null;
  }

  if (!res.ok) {
    const err = json?.error || {};
    const codigo = err.codigo || 'ERROR_HTTP';
    const mensaje = err.mensaje || `Error HTTP ${res.status}`;
    const detalles = err.detalles || [];

    if (res.status === 401 && !skipAuth && typeof onUnauthorizedCb === 'function') {
      onUnauthorizedCb(codigo, mensaje);
    }
    throw new ApiError(res.status, codigo, mensaje, detalles);
  }

  return json as T;
}

export const api = {
  // Autenticación
  login: (email: string, password: string) =>
    request<TokenResponse>('/auth/login', { method: 'POST', body: { email, password }, skipAuth: true }),
  logout: () => request<null>('/auth/logout', { method: 'POST' }),
  me: () => request<Usuario>('/auth/me'),

  // Sitios
  listarSitios: () => request<Sitio[]>('/sitios'),
  crearSitio: (datos: SitioCreate) => request<Sitio>('/sitios', { method: 'POST', body: datos }),
  actualizarSitio: (id: number, datos: SitioUpdate) => request<Sitio>(`/sitios/${id}`, { method: 'PATCH', body: datos }),

  // Categorías
  listarCategorias: (sitioId: number) => request<Categoria[]>(`/sitios/${sitioId}/categorias`),
  crearCategoria: (sitioId: number, datos: CategoriaCreate) =>
    request<Categoria>(`/sitios/${sitioId}/categorias`, { method: 'POST', body: datos }),
  actualizarCategoria: (id: number, datos: CategoriaUpdate) =>
    request<Categoria>(`/categorias/${id}`, { method: 'PATCH', body: datos }),
  eliminarCategoria: (id: number) => request<null>(`/categorias/${id}`, { method: 'DELETE' }),

  // Plantillas (solo lectura)
  listarPlantillas: () => request<Plantilla[]>('/plantillas'),

  // Publicaciones y borradores
  listarPublicaciones: ({
    sitioId,
    estado,
    categoriaId
  }: { sitioId?: number; estado?: EstadoPublicacion; categoriaId?: number } = {}) => {
    const params = new URLSearchParams();
    if (sitioId) params.set('sitio_id', String(sitioId));
    if (estado) params.set('estado', estado);
    if (categoriaId) params.set('categoria_id', String(categoriaId));
    const qs = params.toString();
    return request<Publicacion[]>(`/publicaciones${qs ? `?${qs}` : ''}`);
  },
  crearPublicacion: (datos: PublicacionCreate) =>
    request<Publicacion>('/publicaciones', { method: 'POST', body: datos }),
  actualizarPublicacion: (id: number, datos: PublicacionUpdate) =>
    request<Publicacion>(`/publicaciones/${id}`, { method: 'PATCH', body: datos }),
  eliminarPublicacion: (id: number) => request<null>(`/publicaciones/${id}`, { method: 'DELETE' }),
  publicarPublicacion: (id: number) => request<Publicacion>(`/publicaciones/${id}/publicar`, { method: 'POST' }),
  archivarPublicacion: (id: number) => request<Publicacion>(`/publicaciones/${id}/archivar`, { method: 'POST' }),
  previsualizarPublicacion: (id: number) =>
    request<PublicacionPreviewResponse>(`/publicaciones/${id}/previsualizacion`),

  // Despliegues (solo Admin)
  listarDespliegues: (sitioId: number) => request<Despliegue[]>(`/sitios/${sitioId}/despliegues`),
  solicitarDespliegueManual: (sitioId: number) =>
    request<Despliegue>(`/sitios/${sitioId}/despliegues`, { method: 'POST' }),
  obtenerDespliegue: (id: number) => request<Despliegue>(`/despliegues/${id}`),

  // Métricas (solo Admin)
  obtenerMetricas: (sitioId: number, { fechaInicio, fechaFin }: { fechaInicio?: string; fechaFin?: string } = {}) => {
    const params = new URLSearchParams();
    if (fechaInicio) params.set('fecha_inicio', fechaInicio);
    if (fechaFin) params.set('fecha_fin', fechaFin);
    const qs = params.toString();
    return request<MetricasResponse>(`/sitios/${sitioId}/metricas${qs ? `?${qs}` : ''}`);
  },

  // Usuarios (solo Admin)
  listarUsuarios: () => request<Usuario[]>('/usuarios'),
  crearUsuario: (datos: UsuarioCreate) => request<Usuario>('/usuarios', { method: 'POST', body: datos }),
  actualizarUsuario: (id: number, datos: UsuarioUpdate) =>
    request<Usuario>(`/usuarios/${id}`, { method: 'PATCH', body: datos })
};
