import { assert, test } from 'vitest';
import { BORDE, DOSIS, PUNTOS, ZONAS, aniosLuz, proporcion, velocidad } from './galaxia.ts';
import { INICIO, avanzar, fase, type Estado } from './reglas.ts';

test('lo medido no baja hacia fuera, pero lo que explica la materia visible sí', () => {
  const [dentro, , , , fuera] = PUNTOS;
  assert.isAbove(fuera.medida, dentro.medida);
  assert.isBelow(fuera.visible, 0.7 * dentro.visible);
  assert.strictEqual(fuera, BORDE);
  assert.closeTo(BORDE.visible, 145, 1);
});

test('cada dosis sube la curva y solo la última pasa por lo medido', () => {
  const error = (dosis: number) => Math.max(...PUNTOS.map((z) => Math.abs(velocidad(z, dosis) - z.medida) / z.medida));
  for (let d = 1; d <= DOSIS; d++) assert.isBelow(error(d), error(d - 1));
  assert.isAbove(error(DOSIS - 1), 0.08);
  // A partir de 5 kpc encaja con menos de un 6 % de error; más adentro manda el bulbo y el ajuste es peor.
  for (const z of ZONAS.filter(({ r }) => r > 5)) assert.closeTo(velocidad(z, DOSIS) / z.medida, 1, 0.06, `${z.r} kpc`);
  assert.closeTo(proporcion(DOSIS), 3, 0.1);
});

test('las distancias se redondean a miles de años luz', () => {
  assert.strictEqual(aniosLuz(BORDE.r), 242000);
});

test('las fases van en orden', () => {
  let e: Estado = { ...INICIO, apuesta: 'igual' };
  const vistas = [fase(INICIO)];
  for (let i = 0; i < 5; i++, e = avanzar(e)) vistas.push(fase(e));
  assert.deepEqual(vistas, ['apuesta', 'planetas', 'medir', 'materia', 'salida', 'salida']);
});
