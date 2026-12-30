// Lógica del experimento, sin DOM: todo lo que se ve se deriva de `Estado`.

export type Apuesta = 'si' | 'no' | 'depende';
export type Eleccion = 'puerto' | 'almacen' | 'ambos' | 'ninguno';
export type Fase = 'apuesta' | 'cambio' | 'desguace' | 'giro' | 'lectura';

export interface Estado {
  apuesta: Apuesta | null;
  /** Piezas ya cambiadas, en el orden en que se quitaron. */
  cambiadas: readonly number[];
  /** Cuántas piezas llevaba cambiadas cuando dijiste «ya no es el mismo». */
  corte: number | null;
  /** Si ya se ha montado el segundo barco con las piezas viejas. */
  montado: boolean;
  eleccion: Eleccion | null;
}

export const INICIO: Estado = { apuesta: null, cambiadas: [], corte: null, montado: false, eleccion: null };

export function fase(e: Estado, total: number): Fase {
  if (!e.apuesta) return 'apuesta';
  if (e.cambiadas.length < total) return 'cambio';
  if (!e.montado) return 'desguace';
  return e.eleccion ? 'lectura' : 'giro';
}

export function cambiar(e: Estado, pieza: number): Estado {
  return !e.apuesta || e.cambiadas.includes(pieza) ? e : { ...e, cambiadas: [...e.cambiadas, pieza] };
}

/** Marca el momento actual como el del cambio de identidad o, si ya estaba marcado, lo retira. */
export function alternarCorte(e: Estado): Estado {
  if (e.corte !== null) return { ...e, corte: null };
  return e.cambiadas.length ? { ...e, corte: e.cambiadas.length } : e;
}

export interface Lectura {
  criterio: string;
  explicacion: string;
  /** Choques entre lo que se fue respondiendo. Vacío si todo encaja. */
  tensiones: string[];
  objecion: string;
}

const CRITERIOS: Record<Eleccion, Omit<Lectura, 'tensiones'>> = {
  puerto: {
    criterio: 'La continuidad',
    explicacion:
      'Para ti cuenta la historia sin saltos: el barco del puerto nunca dejó de estar ahí, aunque no le quede ni una astilla de la madera original.',
    objecion:
      'Si una noche hubieran cambiado las quince piezas de golpe, ¿seguiría siendo el mismo barco? ¿Dónde acaba reparar y empieza sustituir?',
  },
  almacen: {
    criterio: 'La materia',
    explicacion:
      'Para ti cuenta de qué está hecho: el barco del almacén tiene las piezas que navegaron con Teseo, y en el mismo orden.',
    objecion:
      'Tu cuerpo también cambia de materia. Si la identidad está en la materia, ¿quién hizo las promesas que hiciste hace diez años?',
  },
  ambos: {
    criterio: 'La forma',
    explicacion: 'Para ti cuenta la estructura: los dos barcos la tienen, así que los dos lo son.',
    objecion:
      'Si los dos son el barco de Teseo, son el mismo barco. Pero uno puede hundirse mientras el otro sigue a flote. Hobbes vio aquí un absurdo.',
  },
  ninguno: {
    criterio: 'Ningún candidato sirve',
    explicacion:
      'Puede que el barco de Teseo dejara de existir por el camino, o que «el barco de Teseo» solo fuera una forma de hablar y no haya un auténtico que encontrar.',
    objecion: 'Entonces, ¿qué es lo que cuidaron los atenienses durante siglos?',
  },
};

export function leer(e: Estado, total: number): Lectura {
  const { apuesta, corte, eleccion } = e;
  if (!eleccion) throw new Error('No hay lectura sin elección');
  const tensiones: string[] = [];

  if (apuesta === 'si' && corte !== null)
    tensiones.push(`Antes de empezar dijiste que seguiría siendo el mismo, pero al cambiar ${piezas(corte)} dejó de serlo.`);
  if (apuesta === 'no' && corte === null)
    tensiones.push('Antes de empezar dijiste que no sería el mismo, pero cambiaste las quince piezas sin señalar en qué momento dejó de serlo.');

  if (corte !== null && (eleccion === 'puerto' || eleccion === 'ambos'))
    tensiones.push(`Dijiste que el barco del puerto dejó de ser el mismo al cambiar ${piezas(corte)}. Ahora vuelve a serlo, y nadie lo ha tocado desde que se completó.`);
  if (corte === null && eleccion === 'almacen')
    tensiones.push('Mientras cambiabas piezas, el del puerto nunca dejó de ser el mismo. Ha dejado de serlo al aparecer otro barco, sin que nadie lo tocara.');
  if (corte === null && eleccion === 'ninguno')
    tensiones.push('Mientras cambiabas piezas, nunca dijiste que dejara de ser el mismo. ¿Cuándo se perdió, entonces?');

  // Con el corte a medias, y sin haberse desdicho, queda la pregunta del montón.
  if (corte !== null && corte < total && (eleccion === 'almacen' || eleccion === 'ninguno'))
    tensiones.push(`Pusiste la frontera al cambiar ${piezas(corte)}. ¿Qué tenía esa pieza que no tuviera la anterior?`);

  return { ...CRITERIOS[eleccion], tensiones };
}

const piezas = (n: number) => (n === 1 ? 'la primera pieza' : `la pieza número ${n}`);
