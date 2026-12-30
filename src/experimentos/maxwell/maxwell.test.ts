import { assert, test } from 'vitest';
import { ALTO, ANCHO, TOTAL, avanzarGas, colocadas, convieneAbrir, crearGas, temperatura, type Gas } from './gas.ts';
import { INICIO, MEZCLADA, ORDENADA, avanzar, calorMinimo, cientifica, fase, leer, type Estado } from './reglas.ts';

/** Generador con semilla, para que cada partida sea siempre la misma. */
const semilla = (s: number) => () => {
  s = (s * 1664525 + 1013904223) % 4294967296;
  return s / 4294967296;
};
const DT = 1 / 60;
/** Segundos simulados hasta que se cumple `fin`, o Infinity si pasa el límite. */
function simular(gas: Gas, azar: () => number, fin: () => boolean, limite: number, antes = () => {}) {
  for (let t = 0; t < limite; t += DT) {
    if (fin()) return t;
    antes();
    avanzarGas(gas, DT, azar);
  }
  return Infinity;
}

test('con la puerta cerrada nadie cruza, nadie se escapa y no se pierde energía', () => {
  const azar = semilla(1);
  const gas = crearGas(azar);
  const energia = () => gas.moleculas.reduce((s, m) => s + m.vx ** 2 + m.vy ** 2, 0);
  const inicial = energia();
  simular(gas, azar, () => false, 60);
  assert.strictEqual(colocadas(gas), TOTAL);
  assert.closeTo(energia(), inicial, inicial * 1e-9);
  assert.isTrue(gas.moleculas.every((m) => m.x > 0 && m.x < ANCHO && m.y > 0 && m.y < ALTO));
});

test('la puerta abierta mezcla y el demonio vuelve a separar, sea cual sea la partida', () => {
  for (let s = 1; s <= 60; s++) {
    const azar = semilla(s * 7919);
    const gas = crearGas(azar);
    gas.abierta = true;
    assert.isBelow(simular(gas, azar, () => colocadas(gas) <= MEZCLADA, 60), 60, `mezcla, partida ${s}`);
    const fin = () => colocadas(gas) >= ORDENADA;
    assert.isBelow(simular(gas, azar, fin, 120, () => (gas.abierta = convieneAbrir(gas))), 120, `orden, partida ${s}`);
    assert.isAbove(temperatura(gas, true), 1.8 * temperatura(gas, false), `temperaturas, partida ${s}`);
    assert.isNotEmpty(gas.llegadas);
  }
});

test('las fases van en orden', () => {
  let e: Estado = { ...INICIO, apuesta: 'si' };
  const vistas = [fase(INICIO)];
  for (let i = 0; i < 5; i++, e = avanzar(e)) vistas.push(fase(e));
  assert.deepEqual(vistas, ['apuesta', 'abierta', 'juego', 'libreta', 'salida', 'salida']);
  assert.strictEqual(fase({ ...e, salida: 'azar' }), 'lectura');
});

test('el calor de borrar sigue el límite de Landauer y se escribe en notación científica', () => {
  assert.closeTo(calorMinimo(1) / 2.8e-21, 1, 0.01);
  assert.strictEqual(cientifica(1.23e-19), '1,2 × 10⁻¹⁹');
  assert.match(leer({ apuesta: 'precio', paso: 3, automatico: false, apuntes: 40, salida: 'mirar' }).recorrido.join(), /al mirar.*40 llegadas.*1,1 × 10⁻¹⁹ julios/);
});
