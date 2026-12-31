// Lógica del experimento, sin DOM. La geometría está en cono.ts.

export type Apuesta = 'huevo' | 'elipse' | 'circulo';
export type Salida = 'testigos' | 'obra' | 'copias' | 'leyenda';
export type Fase = 'apuesta' | 'cortar' | 'explorar' | 'cielo' | 'salida' | 'lectura';

const PASOS = ['cortar', 'explorar', 'cielo', 'salida'] as const;

export interface Estado { apuesta: Apuesta | null; paso: number; salida: Salida | null }
export const INICIO: Estado = { apuesta: null, paso: 0, salida: null };

export function fase(e: Estado): Fase {
  if (!e.apuesta) return 'apuesta';
  return e.salida ? 'lectura' : PASOS[e.paso];
}
export const avanzar = (e: Estado): Estado => ({ ...e, paso: Math.min(e.paso + 1, PASOS.length - 1) });

const ENCAJA =
  'Al darle media vuelta, encaja: las dos puntas son iguales. Abajo el cono es más ancho, pero el corte lo pilla más lejos del centro, y las dos cosas se compensan.';
export const RESULTADO_CORTE: Record<Apuesta, string> = {
  huevo: `No es un huevo, es una elipse. ${ENCAJA}`,
  elipse: `Es una elipse, como decías. ${ENCAJA}`,
  circulo: `Se ha alargado: es una elipse. ${ENCAJA}`,
};

export const PISTAS_CIELO: Record<string, string | undefined> = {
  circulo: 'En un círculo se vuelve siempre al mismo sitio y a la misma velocidad. Este cometa no vuelve.',
  elipse: 'En una elipse se aleja mucho, pero acaba volviendo. Así va el cometa Halley. Este no vuelve.',
};

interface Criterio { criterio: string; explicacion: string; objecion: string }
const CRITERIOS: Record<Salida, Criterio> = {
  testigos: {
    criterio: 'La palabra de quien la conoció',
    explicacion: 'Para ti bastan los testimonios. Sócrates de Constantinopla, de su misma época, escribió que superaba a todos los filósofos de su tiempo.',
    objecion: 'Quienes hablan de ella cuentan sobre todo su virtud y su muerte, y muy poco de sus matemáticas. ¿Qué están elogiando?',
  },
  obra: {
    criterio: 'Sin obra no se puede juzgar',
    explicacion: 'Para ti, sin una página que sea suya con seguridad no se puede decir qué clase de matemática fue.',
    objecion: 'Sócrates, el maestro de Platón, no dejó nada escrito. ¿Dirías lo mismo de él?',
  },
  copias: {
    criterio: 'Escondida en otros textos',
    explicacion: 'Hay historiadores que creen ver su mano en obras que sí se conservan, como el Almagesto de Ptolomeo o la Aritmética de Diofanto.',
    objecion: 'Si un texto se copia, se corrige y se amplía durante siglos, ¿de quién es?',
  },
  leyenda: {
    criterio: 'Cada época inventa la suya',
    explicacion: 'Mártir de la ciencia, heroína de novela, personaje de cine: a Hipatia se la ha contado según lo que hacía falta en cada momento.',
    objecion: 'Este experimento le pone su nombre a un cono. ¿Qué Hipatia se está inventando?',
  },
};

export function leer(e: Estado): Criterio & { recorrido: string[] } {
  const { apuesta, salida } = e;
  if (!apuesta || !salida) throw new Error('Faltan respuestas para la lectura');
  const corte: Record<Apuesta, string> = {
    huevo: 'Esperabas un huevo y salió una elipse. A Durero le pasó algo parecido: la llamó «línea de huevo».',
    elipse: 'Acertaste con la elipse, que engaña a casi todo el mundo.',
    circulo: 'Esperabas otro círculo, pero al inclinar el cuchillo se alarga.',
  };
  return {
    ...CRITERIOS[salida],
    recorrido: [corte[apuesta], 'Sacaste cuatro curvas del mismo cono y volviste a encontrarlas en el cielo.'],
  };
}
