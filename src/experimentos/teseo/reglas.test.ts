import { assert, test } from 'vitest';
import { INICIO, alternarCorte, cambiar, fase, leer, type Estado } from './reglas.ts';

const TOTAL = 15;
const completo = (extra: Partial<Estado>): Estado => ({
  ...INICIO,
  apuesta: 'depende',
  cambiadas: Array.from({ length: TOTAL }, (_, i) => i),
  montado: true,
  ...extra,
});

test('no se cambia nada antes de apostar ni dos veces la misma pieza', () => {
  assert.strictEqual(cambiar(INICIO, 3).cambiadas.length, 0);
  const e = { ...INICIO, apuesta: 'si' as const };
  assert.deepEqual(cambiar(cambiar(e, 3), 3).cambiadas, [3]);
});

test('el corte exige al menos una pieza cambiada y se puede retirar', () => {
  const e = { ...INICIO, apuesta: 'si' as const };
  assert.strictEqual(alternarCorte(e).corte, null);
  const marcado = alternarCorte(cambiar(e, 0));
  assert.strictEqual(marcado.corte, 1);
  assert.strictEqual(alternarCorte(marcado).corte, null);
});

test('la elección no llega hasta cambiar la última pieza y montar el segundo barco', () => {
  const casi = completo({ montado: false, cambiadas: Array.from({ length: TOTAL - 1 }, (_, i) => i) });
  assert.strictEqual(fase(casi, TOTAL), 'cambio');
  assert.strictEqual(fase(cambiar(casi, TOTAL - 1), TOTAL), 'desguace');
  assert.strictEqual(fase(completo({}), TOTAL), 'giro');
});

test('unas respuestas coherentes no dan tensiones', () => {
  assert.deepEqual(leer(completo({ apuesta: 'si', eleccion: 'puerto' }), TOTAL).tensiones, []);
  // La postura de Hobbes: es otro barco cuando no queda ninguna pieza.
  assert.deepEqual(leer(completo({ apuesta: 'no', corte: TOTAL, eleccion: 'almacen' }), TOTAL).tensiones, []);
});

test('señala que la identidad vuelve, se muda o se pierde sin tocar el barco', () => {
  assert.match(leer(completo({ corte: 4, eleccion: 'puerto' }), TOTAL).tensiones.join(), /número 4.*vuelve a serlo/);
  assert.match(leer(completo({ eleccion: 'almacen' }), TOTAL).tensiones.join(), /al aparecer otro barco/);
  assert.match(leer(completo({ eleccion: 'ninguno' }), TOTAL).tensiones.join(), /Cuándo se perdió/);
});

test('un corte a medias plantea la pregunta del montón', () => {
  assert.match(leer(completo({ corte: 1, eleccion: 'almacen' }), TOTAL).tensiones.join(), /la primera pieza/);
});
