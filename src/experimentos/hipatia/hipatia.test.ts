import { assert, test } from 'vitest';
import { ALTURA, MAXIMO, PARABOLA, PERIHELIO, RADIO, ajustar, anguloA, cortar, curva, distancia, enElEspacio } from './cono.ts';
import { INICIO, avanzar, fase, type Estado } from './reglas.ts';

test('todo el borde del corte está sobre el cono y dentro de él', () => {
  for (const g of [0, 20, 48, 54, 60, PARABOLA, 70, MAXIMO])
    for (const { s, y } of cortar(g).borde) {
      const [x, , z] = enElEspacio(g, s, y);
      assert.isTrue(z > -1e-6 && z < ALTURA, `altura a ${g}°`);
      assert.closeTo(Math.hypot(x, y), (RADIO * (ALTURA - z)) / ALTURA, 1e-4, `radio a ${g}°`);
    }
});

test('el corte inclinado no es un huevo: se queda igual al darle media vuelta', () => {
  const { borde, abierta } = cortar(48, 80);
  assert.isFalse(abierta);
  borde.forEach(({ y }, i) => assert.closeTo(y, borde[borde.length - 1 - i].y, 1e-4));
});

test('cada ángulo da su curva, y las exactas se pueden alcanzar', () => {
  assert.strictEqual(curva(ajustar(2)), 'circulo');
  assert.strictEqual(curva(ajustar(40)), 'elipse');
  assert.strictEqual(curva(ajustar(PARABOLA + 1.5)), 'parabola');
  assert.strictEqual(curva(ajustar(200)), 'hiperbola');
  assert.isTrue(cortar(PARABOLA).abierta && cortar(75).abierta);
});

test('las órbitas pasan a la misma distancia del Sol, y solo las abiertas se alejan sin fin', () => {
  for (const e of [0, 0.6, 1, 1.6]) assert.closeTo(distancia(e, 0), PERIHELIO, 1e-9);
  for (const e of [1, 1.6]) assert.closeTo(distancia(e, anguloA(e, 400)), 400, 1e-6);
});

test('las fases van en orden', () => {
  let e: Estado = { ...INICIO, apuesta: 'huevo' };
  const vistas = [fase(INICIO)];
  for (let i = 0; i < 5; i++, e = avanzar(e)) vistas.push(fase(e));
  assert.deepEqual(vistas, ['apuesta', 'cortar', 'explorar', 'cielo', 'salida', 'salida']);
});
