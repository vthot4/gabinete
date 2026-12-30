// Lógica del experimento, sin DOM.

export type Apuesta = 'grande' | 'pequena' | 'iguales';
export type Salida = 'iguales' | 'dos' | 'tamano' | 'probar';
export type Fase = 'apuesta' | 'regla' | 'cuerda' | 'peso' | 'choque' | 'caida' | 'lectura';

/** Pasos guiados: se avanza al ver caer las piedras, no al contestar. */
const PASOS = ['regla', 'cuerda', 'peso', 'choque'] as const;

export interface Estado {
  apuesta: Apuesta | null;
  paso: number;
  salida: Salida | null;
  leida: boolean;
}

export const INICIO: Estado = { apuesta: null, paso: 0, salida: null, leida: false };

export function fase(e: Estado): Fase {
  if (!e.apuesta) return 'apuesta';
  if (!e.salida) return PASOS[e.paso];
  return e.leida ? 'lectura' : 'caida';
}

export const avanzar = (e: Estado): Estado => ({ ...e, paso: Math.min(e.paso + 1, PASOS.length - 1) });

/** Por qué una respuesta no sale de la regla «más peso, más rápido». Las que sí salen no tienen pista. */
export const PISTAS: Record<string, string | undefined> = {
  'cuerda:acelera': 'La regla dice que la pequeña cae más despacio. Si va atada a la grande y se queda atrás, no puede empujarla.',
  'cuerda:nada': 'La regla dice que la pequeña cae más despacio. Si se queda atrás, la cuerda se tensa y tira de la grande.',
  'peso:sola': 'La grande sola pesa 8 kg y las atadas, 12. La regla dice que gana lo que más pesa.',
  'peso:iguales': 'Puede que sea verdad, pero no es lo que dice la regla. Síguela un poco más: gana lo que más pesa.',
};

export const PRESENTACION: Record<Apuesta, string> = {
  grande: 'Es lo que sostenía Aristóteles, así que vamos a tomarlo en serio.',
  pequena: 'Pocos apuestan por ella. Prueba primero con la regla contraria, la de Aristóteles.',
  iguales: '¿Sabrías demostrarlo sin soltar nada? Supón lo contrario, como Aristóteles, y mira adónde lleva.',
};

export interface Lectura {
  criterio: string;
  explicacion: string;
  recorrido: string[];
  objecion: string;
}

const CRITERIOS: Record<Salida, Omit<Lectura, 'recorrido'>> = {
  iguales: {
    criterio: 'El peso no cuenta',
    explicacion: 'Es la salida de Galileo. Si todas caen igual, atarlas no cambia nada y la contradicción desaparece.',
    objecion: 'Una pluma cae más despacio que un martillo. ¿Qué hay que quitarle al mundo para que tu respuesta sea verdad?',
  },
  dos: {
    criterio: 'Siguen siendo dos',
    explicacion: 'Para ti, una cuerda no convierte dos piedras en una, así que la regla no tiene por qué sumar sus pesos.',
    objecion: 'Acorta la cuerda hasta que las piedras se toquen y luego pégalas. ¿En qué momento pasan a ser una sola?',
  },
  tamano: {
    criterio: 'El peso no basta',
    explicacion: 'Para ti, la regla estaba incompleta: también cuentan el tamaño y la forma. En el aire es cierto.',
    objecion: 'Sin aire que apartar, ¿qué más le da a una piedra ser grande o pequeña?',
  },
  probar: {
    criterio: 'Primero, mirar',
    explicacion: 'Para ti, ningún razonamiento sustituye a soltar las piedras y ver qué pasa.',
    objecion: 'La regla se ha contradicho antes de soltar nada de verdad. ¿Qué resultado podría haberla salvado?',
  },
};

export function leer(e: Estado): Lectura {
  const { apuesta, salida } = e;
  if (!apuesta || !salida) throw new Error('Faltan respuestas para la lectura');
  const convencido = salida === 'iguales';
  const camino: Record<Apuesta, string> = {
    grande: convencido
      ? 'Apostaste por la grande y cambiaste de idea antes de la caída de verdad.'
      : 'Apostaste por la grande. Esa regla, tal cual, ya no se sostiene.',
    iguales: convencido
      ? 'Ya apostabas por que llegarían juntas. Ahora tienes un argumento.'
      : 'Apostaste por que llegarían juntas, pero buscaste otra salida al ver la contradicción.',
    pequena:
      'Apostaste por la pequeña. Esa regla cae igual: atadas irían más rápido que la grande, porque la pequeña tira de ella, y más despacio, porque pesan más.',
  };
  return {
    ...CRITERIOS[salida],
    recorrido: ['Con la misma regla, las piedras atadas llegaban después que la grande y también antes.', camino[apuesta]],
  };
}
