import { escribirLectura, mostrarFase, prepararPaso, resolverPaso } from '../../lib/fases.ts';
import { PLANETAS, POR_KPC, SOL, estrella, lineaCon } from './dibujo.ts';
import { BORDE, DOSIS, PUNTOS, aniosLuz, proporcion } from './galaxia.ts';
import { INICIO, avanzar, fase, leer, type Apuesta, type Estado, type Fase, type Salida } from './reglas.ts';

const escena = document.querySelector<HTMLElement>('#escena-rubin')!;
const uno = <T extends Element = HTMLElement>(selector: string) => escena.querySelector<T>(selector)!;
const panel = () => uno(`.panel [data-solo="${fase(estado)}"]`);
const dibujo = uno<SVGSVGElement>('#galaxia');
const planetas = [...escena.querySelectorAll('.planeta')];
const zonas = [...escena.querySelectorAll<SVGGElement>('.zona')];
const medidas = [...escena.querySelectorAll('.medida')];
const estrellas = [...escena.querySelectorAll<SVGElement>('.estrellas circle')].map((el) => ({
  el,
  r: Number(el.dataset.r),
  a: Number(el.dataset.a),
}));
const quieto = matchMedia('(prefers-reduced-motion: reduce)');

const DESCRIPCION: Record<Fase, string> = {
  apuesta: 'Una galaxia vista casi de canto, con mucha luz en el centro y poca en el borde',
  planetas: 'El Sol y cuatro planetas: Mercurio va a 47 km/s, la Tierra a 30, Júpiter a 13 y Neptuno a 5',
  medir: 'Una galaxia con cinco zonas para medir y, debajo, una gráfica de velocidad según la distancia al centro',
  materia: 'La galaxia, tus cinco medidas y la línea de la velocidad que explica la materia',
  salida: 'La galaxia, tus cinco medidas y la línea que ya pasa por ellas',
  lectura: 'La galaxia, tus cinco medidas y la línea que ya pasa por ellas',
};

let estado: Estado = INICIO;
let hechas = new Set<number>();
let dosis = 0;
let girando = false;
let vueltas = 0; // segundos que llevan girando los planetas
let espera = 0;

const miles = (n: number) => n.toLocaleString('es-ES', { useGrouping: 'always' } as Intl.NumberFormatOptions);

function medir(i: number) {
  if (fase(estado) !== 'medir' || hechas.has(i)) return;
  hechas.add(i);
  pintarMedidas();
  const z = PUNTOS[i];
  panel().querySelector('.progreso')!.textContent =
    `A ${miles(aniosLuz(z.r))} años luz del centro: ${z.medida} km/s. La materia que se ve explica ${Math.round(z.visible)}.`;
  if (hechas.size === PUNTOS.length)
    resolverPaso(panel(), `No frenan. En el borde van a ${BORDE.medida} km/s, el doble de lo que explica la materia que se ve.`);
}

function pintarMedidas() {
  const activa = fase(estado) === 'medir';
  zonas.forEach((zona, i) => {
    zona.classList.toggle('hecha', hechas.has(i));
    medidas[i].classList.toggle('hecha', hechas.has(i));
    if (activa && !hechas.has(i)) {
      zona.setAttribute('role', 'button');
      zona.setAttribute('tabindex', '0');
      zona.setAttribute('aria-label', `Medir la zona ${i + 1} de ${PUNTOS.length}, contando desde el centro`);
    } else for (const a of ['role', 'tabindex', 'aria-label']) zona.removeAttribute(a);
  });
}

function pintarMateria() {
  uno('.esperada').setAttribute('d', lineaCon(dosis));
  uno('.halo').style.opacity = String(dosis / DOSIS);
  uno('.rotulo-esperada').textContent = dosis ? '' : 'Lo que explica la luz';
}

function anadir() {
  dosis += 1;
  pintarMateria();
  const kilos = proporcion(dosis).toFixed(1).replace('.', ',').replace(',0', '');
  panel().querySelector('.progreso')!.textContent = `Por cada kilo que se ve: ${kilos} que no se ve.`;
  if (dosis === DOSIS)
    resolverPaso(panel(), 'Ya pasa por tus medidas. Para que esta galaxia no se deshaga, hace falta unas tres veces más materia invisible que visible.');
}

let antes = 0;
function cuadro(ahora: number) {
  requestAnimationFrame(cuadro);
  const dt = Math.min((ahora - antes) / 1000, 0.05);
  antes = ahora;
  const f = fase(estado);
  if (f === 'planetas') {
    if (!girando) return;
    vueltas += dt;
    planetas.forEach((el, i) => {
      const { r, velocidad } = PLANETAS[i];
      const a = (velocidad * 2.4 * vueltas) / r;
      el.setAttribute('transform', `translate(${(SOL.x + r * Math.cos(a)).toFixed(1)} ${(SOL.y - r * Math.sin(a)).toFixed(1)})`);
    });
  } else if (!quieto.matches) {
    // Todas a la misma velocidad, que es más o menos lo que se mide: las de dentro completan antes la vuelta.
    for (const e of estrellas) {
      e.a += (14 * dt) / (e.r * POR_KPC);
      e.el.setAttribute('transform', estrella(e.r, e.a));
    }
  }
}

function actualizar(nuevo: Estado) {
  clearTimeout(espera);
  estado = nuevo;
  const f = fase(estado);
  dibujo.setAttribute('role', f === 'medir' ? 'group' : 'img');
  dibujo.setAttribute('aria-label', DESCRIPCION[f]);

  if (f === 'planetas' || f === 'medir' || f === 'materia') prepararPaso(panel());
  if (f === 'apuesta') {
    hechas = new Set();
    dosis = 0;
    girando = false;
    pintarMateria();
  }
  if (f === 'medir') panel().querySelector('.progreso')!.textContent = `Te quedan ${PUNTOS.length} zonas por medir.`;
  if (f === 'materia') panel().querySelector('.progreso')!.textContent = 'De momento, solo cuenta lo que se ve.';
  pintarMedidas();
  if (f === 'lectura') {
    const lectura = leer(estado);
    escribirLectura(escena, lectura, lectura.recorrido);
  }

  mostrarFase(escena, f);
}

const acciones: Record<string, () => void> = {
  girar: () => {
    girando = true;
    vueltas = 0;
    panel().querySelector<HTMLElement>('.respuestas-paso')!.hidden = true;
    espera = window.setTimeout(
      () => resolverPaso(panel(), 'Cuanto más lejos del Sol, más despacio: Mercurio va nueve veces más rápido que Neptuno. En una galaxia debería pasar algo parecido.'),
      3500,
    );
  },
  medir: () => medir(PUNTOS.findIndex((_, i) => !hechas.has(i))),
  anadir,
  seguir: () => actualizar(avanzar(estado)),
  reiniciar: () => actualizar(INICIO),
};

escena.addEventListener('click', (ev) => {
  const objetivo = ev.target as Element;
  const zona = objetivo.closest<SVGGElement>('.zona');
  if (zona) return medir(Number(zona.dataset.zona));
  const boton = objetivo.closest<HTMLButtonElement>('button');
  if (!boton) return;
  const { apuesta, salida, accion } = boton.dataset;
  if (apuesta) actualizar({ ...estado, apuesta: apuesta as Apuesta });
  else if (salida) actualizar({ ...estado, salida: salida as Salida });
  else if (accion) acciones[accion]();
});
dibujo.addEventListener('keydown', (ev) => {
  const zona = (ev.target as Element).closest<SVGGElement>('.zona');
  if (!zona || (ev.key !== 'Enter' && ev.key !== ' ')) return;
  ev.preventDefault();
  medir(Number(zona.dataset.zona));
});

actualizar(INICIO);
requestAnimationFrame(cuadro);
