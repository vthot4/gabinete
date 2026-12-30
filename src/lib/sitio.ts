export const SITIO = {
  titulo: 'Gabinete',
  descripcion: 'Experimentos mentales para hacer con las manos.',
  autor: 'Víctor Martínez Bahillo',
};

/** Ruta interna con la base del sitio: ruta('/x/') → /gabinete/x/ */
export const ruta = (camino: string) => `${import.meta.env.BASE_URL.replace(/\/$/, '')}${camino}`;
