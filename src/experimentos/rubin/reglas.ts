// Lógica del experimento, sin DOM. Los datos están en galaxia.ts.

export type Apuesta = 'despacio' | 'igual' | 'rapido';
export type Salida = 'oscura' | 'gravedad' | 'apagada' | 'medida';
export type Fase = 'apuesta' | 'planetas' | 'medir' | 'materia' | 'salida' | 'lectura';

const PASOS = ['planetas', 'medir', 'materia', 'salida'] as const;

export interface Estado { apuesta: Apuesta | null; paso: number; salida: Salida | null }
export const INICIO: Estado = { apuesta: null, paso: 0, salida: null };

export function fase(e: Estado): Fase {
  if (!e.apuesta) return 'apuesta';
  return e.salida ? 'lectura' : PASOS[e.paso];
}
export const avanzar = (e: Estado): Estado => ({ ...e, paso: Math.min(e.paso + 1, PASOS.length - 1) });

interface Criterio { criterio: string; explicacion: string; objecion: string }
const CRITERIOS: Record<Salida, Criterio> = {
  oscura: {
    criterio: 'Hay algo que no vemos',
    explicacion: 'Es la respuesta más aceptada: las galaxias están envueltas en materia que no emite luz y solo se nota por su gravedad.',
    objecion: 'Se lleva décadas buscándola en detectores y nadie ha atrapado una partícula. ¿Cuánto tiempo sin encontrarla te haría cambiar de idea?',
  },
  gravedad: {
    criterio: 'La ley está incompleta',
    explicacion: 'Es la línea de Mordehai Milgrom: no falta materia, sino que la gravedad se comporta de otra forma cuando es muy débil.',
    objecion: 'Esa idea acierta con muchas galaxias, pero se queda corta en los cúmulos de galaxias. ¿La salvarías añadiendo un poco de materia invisible?',
  },
  apagada: {
    criterio: 'Materia normal, pero apagada',
    explicacion: 'Para ti no hace falta nada exótico: bastarían planetas, estrellas apagadas o agujeros negros que no brillan.',
    objecion: 'Se buscaron vigilando millones de estrellas durante años, y aparecieron muchos menos de los necesarios. ¿Dónde más mirarías?',
  },
  medida: {
    criterio: 'Primero, revisar las medidas',
    explicacion: 'Para ti, antes de llenar el universo de algo invisible hay que descartar un error.',
    objecion: 'En 1980, Rubin y su equipo publicaron 21 galaxias, y en ninguna frenaban las estrellas de fuera. ¿Cuántas harían falta para convencerte?',
  },
};

export function leer(e: Estado): Criterio & { recorrido: string[] } {
  const { apuesta, salida } = e;
  if (!apuesta || !salida) throw new Error('Faltan respuestas para la lectura');
  const camino: Record<Apuesta, string> = {
    despacio: 'Apostaste por que las de fuera irían más despacio. Es lo razonable, y es lo que no pasa.',
    igual: 'Apostaste por que irían más o menos igual, y acertaste. Lo difícil es explicar por qué.',
    rapido: 'Apostaste por que las de fuera irían más rápido. En esta galaxia ganan por poco, y ya eso es muy raro.',
  };
  return {
    ...CRITERIOS[salida],
    recorrido: [camino[apuesta], 'Para que las cuentas salieran, añadiste unos tres kilos invisibles por cada kilo que se ve.'],
  };
}
