import { mostrarFase, rellenarLista } from '../../lib/fases.ts';
import {
  INICIO, alternarCorte, cambiar, fase, leer,
  type Apuesta, type Eleccion, type Estado,
} from './reglas.ts';

const escena = document.querySelector<HTMLElement>('#escena-teseo')!;
const uno = <T extends Element = HTMLElement>(selector: string) => escena.querySelector<T>(selector)!;
const varios = <T extends Element = HTMLElement>(selector: string) => [...escena.querySelectorAll<T>(selector)];

const barco = uno<SVGSVGElement>('#barco-puerto');
const piezas = varios<SVGGElement>('#barco-puerto .pieza');
const TOTAL = piezas.length;

let estado: Estado = INICIO;

varios<SVGGElement>('#barco-almacen .pieza').forEach((p, i) => p.style.setProperty('--i', String(i)));

function actualizar(nuevo: Estado) {
  estado = nuevo;
  const f = fase(estado, TOTAL);
  const { cambiadas, corte } = estado;

  // Mientras se cambian piezas, el dibujo es un grupo de botones; el resto del tiempo, una imagen.
  barco.setAttribute('role', f === 'cambio' ? 'group' : 'img');
  barco.setAttribute('aria-label', `Barco de Teseo, con ${cambiadas.length} de ${TOTAL} piezas nuevas`);
  piezas.forEach((p, i) => {
    const nueva = cambiadas.includes(i);
    p.classList.toggle('nueva', nueva);
    if (f === 'cambio') {
      p.setAttribute('role', 'button');
      p.setAttribute('tabindex', '0');
      p.setAttribute('aria-label', `Cambiar ${p.dataset.nombre}`);
      p.setAttribute('aria-disabled', String(nueva));
    } else {
      for (const a of ['role', 'tabindex', 'aria-label', 'aria-disabled']) p.removeAttribute(a);
    }
  });

  uno('.pila-piezas').replaceChildren(
    ...cambiadas.map((i) => {
      const resto = document.createElement('span');
      resto.className = ['mastil', 'vela', 'quilla'].find((t) => piezas[i].classList.contains(t)) ?? 'tabla';
      return resto;
    }),
  );

  const marcado = corte === null ? '' : `Para ti dejó de ser el mismo al cambiar la pieza número ${corte}.`;
  uno('.cuenta').textContent = `Has cambiado ${cambiadas.length} de ${TOTAL}. ${marcado}`;
  uno('.resumen-corte').textContent = marcado || 'Y en ningún momento has dicho que dejara de ser el mismo barco.';
  for (const boton of varios<HTMLButtonElement>('[data-accion="corte"]')) {
    boton.textContent = corte === null ? 'Ya no es el mismo' : 'Retirar lo dicho';
    boton.disabled = cambiadas.length === 0;
  }

  if (f === 'lectura') {
    const lectura = leer(estado, TOTAL);
    uno('.criterio').textContent = lectura.criterio;
    uno('.explicacion').textContent = lectura.explicacion;
    uno('.objecion').textContent = lectura.objecion;
    uno('.apuntes').hidden = lectura.tensiones.length === 0;
    rellenarLista(uno('.apuntes ul'), lectura.tensiones);
  }

  mostrarFase(escena, f);
}

const siguiente = () => piezas.findIndex((_, i) => !estado.cambiadas.includes(i));

const acciones: Record<string, () => Estado> = {
  otra: () => cambiar(estado, siguiente()),
  todas: () => piezas.reduce((e, _, i) => cambiar(e, i), estado),
  corte: () => alternarCorte(estado),
  montar: () => ({ ...estado, montado: true }),
  reiniciar: () => INICIO,
};

escena.addEventListener('click', (ev) => {
  const objetivo = ev.target as Element;
  const pieza = objetivo.closest<SVGGElement>('#barco-puerto .pieza');
  if (pieza) {
    if (escena.dataset.fase === 'cambio') actualizar(cambiar(estado, Number(pieza.dataset.pieza)));
    return;
  }
  const boton = objetivo.closest<HTMLButtonElement>('button');
  if (!boton) return;
  const { apuesta, eleccion, accion } = boton.dataset;
  if (apuesta) actualizar({ ...estado, apuesta: apuesta as Apuesta });
  else if (eleccion) actualizar({ ...estado, eleccion: eleccion as Eleccion });
  else if (accion) actualizar(acciones[accion]());
});

barco.addEventListener('keydown', (ev) => {
  const pieza = (ev.target as Element).closest<SVGGElement>('.pieza');
  if (!pieza || escena.dataset.fase !== 'cambio' || (ev.key !== 'Enter' && ev.key !== ' ')) return;
  ev.preventDefault();
  actualizar(cambiar(estado, Number(pieza.dataset.pieza)));
});
