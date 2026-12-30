// Lógica del experimento, sin DOM. La física de la caja está en gas.ts.

export type Apuesta = 'si' | 'no' | 'precio';
export type Salida = 'borrar' | 'mirar' | 'azar' | 'imposible';
export type Fase = 'apuesta' | 'abierta' | 'juego' | 'libreta' | 'salida' | 'lectura';

const PASOS = ['abierta', 'juego', 'libreta', 'salida'] as const;

/** Moléculas en su sitio para dar la caja por ordenada, y por mezclada. */
export const ORDENADA = 14;
export const MEZCLADA = 9;

export interface Estado {
  apuesta: Apuesta | null;
  paso: number;
  /** Si se dejó el trabajo al demonio automático. */
  automatico: boolean;
  apuntes: number;
  salida: Salida | null;
}

export const INICIO: Estado = { apuesta: null, paso: 0, automatico: false, apuntes: 0, salida: null };

export function fase(e: Estado): Fase {
  if (!e.apuesta) return 'apuesta';
  return e.salida ? 'lectura' : PASOS[e.paso];
}

export const avanzar = (e: Estado): Estado => ({ ...e, paso: Math.min(e.paso + 1, PASOS.length - 1) });

export const PISTAS: Record<string, string | undefined> = {
  otra: 'También se llenará. La caja puede quedar como al principio, pero el demonio no: cada vez arrastra más libretas llenas.',
  dejar: 'Sin saber si una molécula es rápida o lenta, abriría a ciegas. Ya has visto qué pasa cuando la puerta no distingue.',
};

const BOLTZMANN = 1.380649e-23; // J/K
/** Calor mínimo, en julios, que suelta borrar `bits` a temperatura ambiente, según el límite de Landauer. */
export const calorMinimo = (bits: number) => bits * BOLTZMANN * 293 * Math.LN2;

const SUPERINDICES = '⁰¹²³⁴⁵⁶⁷⁸⁹';
/** 1.23e-19 → «1,2 × 10⁻¹⁹» */
export function cientifica(x: number): string {
  const [cifra, exponente] = x.toExponential(1).split('e');
  const digitos = [...exponente.replace(/^[+-]/, '')].map((d) => SUPERINDICES[Number(d)]).join('');
  return `${cifra.replace('.', ',')} × 10${exponente.startsWith('-') ? '⁻' : ''}${digitos}`;
}

export interface Lectura {
  criterio: string;
  explicacion: string;
  recorrido: string[];
  objecion: string;
}

const CRITERIOS: Record<Salida, Omit<Lectura, 'recorrido'>> = {
  borrar: {
    criterio: 'Olvidar cuesta',
    explicacion: 'Es la respuesta de Landauer y Bennett: mirar puede salir gratis, pero borrar lo que has visto, no.',
    objecion: 'Para calcular lo que cuesta borrar se suele usar la propia segunda ley. ¿La estás defendiendo o la estás dando por supuesta?',
  },
  mirar: {
    criterio: 'Saber cuesta',
    explicacion: 'Es la línea de Szilard y Brillouin: averiguar cómo va una molécula ya gasta, al menos, lo que se gana ordenándola.',
    objecion: 'Bennett defendió que se puede medir sin ese coste. Si mirar puede salir gratis, ¿dónde se paga?',
  },
  azar: {
    criterio: 'Una ley de grandes números',
    explicacion: 'Es lo que quería mostrar Maxwell: la segunda ley habla de cantidades enormes de moléculas, no de cada una.',
    objecion: 'Con dieciséis moléculas ha salido en un rato. ¿Por qué nadie ha construido una nevera que funcione así?',
  },
  imposible: {
    criterio: 'El demonio también es materia',
    explicacion: 'Es la línea de Smoluchowski: una puerta tan ligera como para que la abra una molécula acabaría temblando con el calor y se abriría al azar.',
    objecion: 'Eso descarta una puerta automática. ¿Descarta también a alguien que mira y decide?',
  },
};

export function leer(e: Estado): Lectura {
  const { apuesta, salida, automatico, apuntes } = e;
  if (!apuesta || !salida) throw new Error('Faltan respuestas para la lectura');
  const hayFactura = salida === 'borrar' || salida === 'mirar';
  const camino: Record<Apuesta, string> = {
    si: hayFactura
      ? 'Apostaste por que se podía sin gastar nada y has acabado encontrando dónde se paga.'
      : 'Apostaste por que se podía sin gastar nada, y no has encontrado ninguna factura.',
    no: 'Apostaste por que era imposible y en la caja ha salido. Lo difícil es decir qué tiene de malo.',
    precio: hayFactura
      ? `Apostaste por que algo costaría y ya sabes dónde lo pondrías en la cuenta: al ${salida}.`
      : 'Apostaste por que algo costaría, pero no lo has puesto en la cuenta del demonio.',
  };
  return {
    ...CRITERIOS[salida],
    recorrido: [
      camino[apuesta],
      `${automatico ? 'El demonio ordenó la caja por ti' : 'Ordenaste tú la caja'}, y para eso hubo que fijarse en ${apuntes} llegadas a la puerta. Borrar esos apuntes soltaría, como mínimo, ${cientifica(calorMinimo(apuntes))} julios.`,
    ],
  };
}
