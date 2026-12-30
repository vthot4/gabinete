import { assert, test } from 'vitest';
import { ALTURA, duracion, recorrido } from './caida.ts';
import { INICIO, PISTAS, avanzar, fase, leer, type Estado } from './reglas.ts';

test('los pasos van en orden y no se pasan del último', () => {
  let e: Estado = { ...INICIO, apuesta: 'grande' };
  const vistas = [fase(INICIO)];
  for (let i = 0; i < 5; i++, e = avanzar(e)) vistas.push(fase(e));
  assert.deepEqual(vistas, ['apuesta', 'regla', 'cuerda', 'peso', 'choque', 'choque']);
  assert.strictEqual(fase({ ...e, salida: 'dos' }), 'caida');
  assert.strictEqual(fase({ ...e, salida: 'dos', leida: true }), 'lectura');
});

test('solo la respuesta que sigue la regla deja pasar sin pista', () => {
  const sinPista = (paso: string, opciones: string[]) => opciones.filter((o) => !PISTAS[`${paso}:${o}`]);
  assert.deepEqual(sinPista('cuerda', ['frena', 'acelera', 'nada']), ['frena']);
  assert.deepEqual(sinPista('peso', ['sola', 'atadas', 'iguales']), ['atadas']);
});

test('la lectura distingue a quien cambia de idea', () => {
  const e: Estado = { apuesta: 'grande', paso: 3, salida: 'iguales', leida: true };
  assert.match(leer(e).recorrido.join(), /cambiaste de idea/);
  assert.notMatch(leer({ ...e, salida: 'dos' }).recorrido.join(), /cambiaste de idea/);
});

test('sin aire llegan a la vez; con aire, la grande gana por centímetros y las atadas quedan en medio', () => {
  assert.strictEqual(duracion([8], false), duracion([8, 4], false));
  const t = duracion([8], true);
  const falta = (masas: number[]) => ALTURA - recorrido(t, masas, true);
  assert.closeTo(falta([8]), 0, 1e-9);
  assert.isTrue(0 < falta([8, 4]) && falta([8, 4]) < falta([4]) && falta([4]) < 0.5);
  assert.isTrue(t > duracion([8], false));
});
