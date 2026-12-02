/**
 * Tipos e interfaces TypeScript sincronizados con los esquemas Pydantic v2 de API 1 (cms-core-api).
 */

export type RolUsuario = 'ADMINISTRADOR' | 'USUARIO';
export type EstadoPublicacion = 'BORRADOR' | 'PUBLICADA' | 'ARCHIVADA';
export type EstadoDespliegue = 'SOLICITADO' | 'EN_PROCESO' | 'COMPLETADO' | 'FALLIDO';
export type MotivoDespliegue = 'PUBLICACION' | 'EDICION' | 'ARCHIVADO' | 'MANUAL';

export interface TokenResponse {
  token_acceso: string;
  tipo_token: string;
  expira_en_minutos: number;
}

export interface Usuario {
  usuario_id: number;
  email: string;
  nombre: string;
  rol: RolUsuario;
  activo: boolean;
  created_at: string;
}

export interface UsuarioCreate {
  email: string;
  nombre: string;
  password: string;
  rol: RolUsuario;
  activo?: boolean;
}

export interface UsuarioUpdate {
  nombre?: string;
  rol?: RolUsuario;
  activo?: boolean;
  password?: string;
}

export interface Sitio {
  sitio_id: number;
  nombre: string;
  slug: string;
  url_destino: string | null;
  configuracion: Record<string, unknown>;
  created_at: string;
}

export interface SitioCreate {
  nombre: string;
  slug: string;
  url_destino?: string | null;
  configuracion?: Record<string, unknown>;
}

export interface SitioUpdate {
  nombre?: string;
  slug?: string;
  url_destino?: string | null;
  configuracion?: Record<string, unknown>;
}

export interface Categoria {
  categoria_id: number;
  sitio_id: number;
  nombre: string;
  slug: string;
  created_at: string;
}

export interface CategoriaCreate {
  nombre: string;
  slug: string;
}

export interface CategoriaUpdate {
  nombre?: string;
  slug?: string;
}

export interface Plantilla {
  plantilla_id: number;
  nombre: string;
  descripcion: string | null;
}

export interface Publicacion {
  publicacion_id: number;
  sitio_id: number;
  categoria_id: number | null;
  plantilla_id: number;
  autor_id: number;
  titulo: string;
  slug: string;
  contenido: string;
  resumen: string | null;
  imagen_url: string | null;
  estado: EstadoPublicacion;
  created_at: string;
  updated_at: string;
  published_at: string | null;
  archived_at: string | null;
  despliegue_id?: number | null;
}

export interface PublicacionCreate {
  sitio_id: number;
  titulo: string;
  slug: string;
  categoria_id?: number | null;
  plantilla_id?: number | null;
  contenido?: string;
  resumen?: string | null;
  imagen_url?: string | null;
}

export interface PublicacionUpdate {
  titulo?: string;
  slug?: string;
  categoria_id?: number | null;
  plantilla_id?: number | null;
  contenido?: string;
  resumen?: string | null;
  imagen_url?: string | null;
}

export interface PublicacionPreviewResponse {
  publicacion: Publicacion;
  sitio: Sitio;
  plantilla: Plantilla;
  categoria: Categoria | null;
  html_preview: string;
}

export interface Despliegue {
  despliegue_id: number;
  sitio_id: number;
  publicacion_id: number | null;
  motivo: MotivoDespliegue;
  solicitado_por: number;
  estado: EstadoDespliegue;
  url_resultado: string | null;
  detalle_error: string | null;
  created_at: string;
  finished_at: string | null;
}

export interface RendimientoSearchConsole {
  impresiones: number | null;
  clics: number | null;
  ctr: number | null;
  posicion_media: number | null;
}

export interface DatosMetricas {
  visitas_totales: number | null;
  usuarios_unicos: number | null;
  paginas_vistas: number | null;
  tiempo_promedio_segundos: number | null;
  tasa_rebote: number | null;
  fuente_trafico_principal: string | null;
  search_console: RendimientoSearchConsole | null;
}

export interface MetricasResponse {
  sitio_id: number;
  disponible: boolean;
  mensaje: string;
  datos: DatosMetricas | null;
}
