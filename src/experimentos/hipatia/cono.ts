// Geometría de un cono recto cortado por un plano, sin DOM. El vértice está arriba, a z = ALTURA, y la base a z = 0.

export const ALTURA = 200;
export const RADIO = 100;
/** Altura a la que el cuchillo cruza el eje. */
export const PIVOTE = 140;
export const MAXIMO = 80; // grados
const K = RADIO / ALTURA;
/** Inclinación del lado del cono: el único ángulo que da una parábola. */
export const PARABOLA = (Math.atan(1 / K) * 180) / Math.PI;

export type Curva = 'circulo' | 'elipse' | 'parabola' | 'hiperbola';
export const CURVAS: Record<Curva, string> = {
  circulo: 'Círculo',
  elipse: 'Elipse',
  parabola: 'Parábola',
  hiperbola: 'Hipérbola',
};

export function curva(grados: number): Curva {
  if (grados === 0) return 'circulo';
  if (grados === PARABOLA) return 'parabola';
  return grados < PARABOLA ? 'elipse' : 'hiperbola';
}

/** Ajusta al círculo y a la parábola, que solo salen en un ángulo exacto. */
export function ajustar(grados: number): number {
  const g = Math.min(MAXIMO, Math.max(0, grados));
  if (g < 4) return 0;
  return Math.abs(g - PARABOLA) < 2.5 ? PARABOLA : g;
}

export interface Corte {
  /** Puntos del borde, de abajo arriba: `s`, a lo largo del corte; `y`, media anchura. */
  borde: { s: number; y: number }[];
  /** Si la base del cono interrumpe la curva. */
  abierta: boolean;
}

export function cortar(grados: number, pasos = 60): Corte {
  const t = (grados * Math.PI) / 180;
  const sen = Math.sin(t);
  const cos = Math.cos(t);
  const d = K * (ALTURA - PIVOTE);
  const arriba = d / (cos + K * sen);
  const cierre = grados < PARABOLA ? -d / (cos - K * sen) : -Infinity;
  const base = grados > 0 ? -PIVOTE / sen : -Infinity;
  const abajo = Math.max(cierre, base);
  const borde = Array.from({ length: pasos + 1 }, (_, i) => {
    // Más puntos cerca de los extremos, donde la curva gira más deprisa.
    const s = abajo + ((arriba - abajo) * (1 - Math.cos((Math.PI * i) / pasos))) / 2;
    return { s, y: Math.sqrt(Math.max(0, (d - K * s * sen) ** 2 - (s * cos) ** 2)) };
  });
  return { borde, abierta: base > cierre };
}

/** Punto del plano del cuchillo, en coordenadas del cono. */
export function enElEspacio(grados: number, s: number, y: number): [number, number, number] {
  const t = (grados * Math.PI) / 180;
  return [s * Math.cos(t), y, PIVOTE + s * Math.sin(t)];
}

// ---------- Las mismas curvas alrededor del Sol ----------

/** Excentricidad de cada curva en el dibujo del cielo. */
export const EXCENTRICIDAD: Record<Curva, number> = { circulo: 0, elipse: 0.6, parabola: 1, hiperbola: 1.6 };
export const PERIHELIO = 45;
const GM = 400_000;

export const distancia = (e: number, angulo: number) => (PERIHELIO * (1 + e)) / (1 + e * Math.cos(angulo));
/** Velocidad angular: un cometa barre áreas iguales en tiempos iguales. */
export const giro = (e: number, angulo: number) => Math.sqrt(GM * PERIHELIO * (1 + e)) / distancia(e, angulo) ** 2;
/** Ángulo al que un cometa que no vuelve está a `r` del Sol. */
export const anguloA = (e: number, r: number) => Math.acos(((PERIHELIO * (1 + e)) / r - 1) / e);
