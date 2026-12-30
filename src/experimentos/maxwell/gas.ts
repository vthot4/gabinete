// Gas de juguete, sin DOM: moléculas rápidas y lentas en una caja partida por una pared con una puerta.
// No chocan entre sí: así cada una conserva su velocidad y se puede seguir.

export const ANCHO = 360;
export const ALTO = 210;
export const PARED = ANCHO / 2;
export const PUERTA = { arriba: 52, abajo: 158 };
export const RADIO = 6;
const RAPIDA = 190; // unidades por segundo
const LENTA = 80;
const POR_TIPO = 8;
export const TOTAL = 2 * POR_TIPO;

export interface Molecula { x: number; y: number; vx: number; vy: number; rapida: boolean }
export interface Gas {
  moleculas: Molecula[];
  abierta: boolean;
  /** Una entrada por cada molécula que llega al hueco de la puerta, abierta o no: true si era rápida. */
  llegadas: boolean[];
}

type Azar = () => number;

/** Sale rebotada de una pared vertical en una dirección al azar, sin perder velocidad. */
function rebotar(m: Molecula, sentido: 1 | -1, azar: Azar) {
  const v = Math.hypot(m.vx, m.vy);
  const angulo = (azar() - 0.5) * 1.9;
  m.vx = sentido * v * Math.cos(angulo);
  m.vy = v * Math.sin(angulo);
}

/** Todo en orden: las lentas a la izquierda y las rápidas a la derecha. */
export function crearGas(azar: Azar = Math.random): Gas {
  const moleculas = Array.from({ length: TOTAL }, (_, i) => {
    const rapida = i >= POR_TIPO;
    const m: Molecula = {
      x: 20 + azar() * (PARED - 40) + (rapida ? PARED : 0),
      y: 20 + azar() * (ALTO - 40),
      vx: rapida ? RAPIDA : LENTA,
      vy: 0,
      rapida,
    };
    rebotar(m, azar() < 0.5 ? 1 : -1, azar);
    return m;
  });
  return { moleculas, abierta: false, llegadas: [] };
}

const enElHueco = (y: number) => y > PUERTA.arriba + RADIO && y < PUERTA.abajo - RADIO;

/** Avanza `dt` segundos. Con dt ≤ 1/30 ninguna molécula se salta la pared. */
export function avanzarGas(gas: Gas, dt: number, azar: Azar = Math.random) {
  for (const m of gas.moleculas) {
    const antes = m.x - PARED;
    m.x += m.vx * dt;
    m.y += m.vy * dt;
    if (m.y < RADIO) { m.y = RADIO; m.vy = Math.abs(m.vy); }
    if (m.y > ALTO - RADIO) { m.y = ALTO - RADIO; m.vy = -Math.abs(m.vy); }
    if (m.x < RADIO) { m.x = RADIO; rebotar(m, 1, azar); }
    if (m.x > ANCHO - RADIO) { m.x = ANCHO - RADIO; rebotar(m, -1, azar); }

    const llega = Math.abs(antes) >= RADIO && Math.abs(m.x - PARED) < RADIO;
    if (!llega) continue;
    const hueco = enElHueco(m.y);
    if (hueco) gas.llegadas.push(m.rapida);
    if (hueco && gas.abierta) continue;
    const lado = antes < 0 ? -1 : 1;
    m.x = PARED + lado * RADIO;
    rebotar(m, lado, azar);
  }
}

const aLaDerecha = (m: Molecula) => m.x > PARED;

/** Cuántas moléculas están en su sitio: rápidas a la derecha y lentas a la izquierda. */
export const colocadas = (gas: Gas) => gas.moleculas.filter((m) => m.rapida === aLaDerecha(m)).length;

/** Energía media de un lado, de 0 a 1. Es a lo que llamamos temperatura. */
export function temperatura(gas: Gas, derecha: boolean): number {
  const lado = gas.moleculas.filter((m) => aLaDerecha(m) === derecha);
  if (!lado.length) return 0;
  return lado.reduce((s, m) => s + m.vx ** 2 + m.vy ** 2, 0) / lado.length / RAPIDA ** 2;
}

/** Lo que haría un buen demonio: abrir solo si lo que está a punto de llegar va en el sentido correcto. */
export function convieneAbrir(gas: Gas): boolean {
  const VISTA = 0.2; // segundos por delante
  let sirve = false;
  for (const m of gas.moleculas) {
    const distancia = (PARED - m.x) * Math.sign(m.vx);
    if (distancia < 0 || distancia - RADIO > Math.abs(m.vx) * VISTA) continue;
    if (!enElHueco(m.y + (m.vy * distancia) / Math.abs(m.vx))) continue;
    if (m.rapida !== m.vx > 0) return false;
    sirve = true;
  }
  return sirve;
}
