/**
 * Cada escena enseña una fase a la vez: los elementos con `data-solo="a b"` se ven solo en esas fases.
 * En la última, `lectura`, aparece también «Qué dijeron otros».
 */
export function mostrarFase(escena: HTMLElement, fase: string) {
  const cambia = escena.dataset.fase !== fase;
  escena.dataset.fase = fase;
  for (const el of escena.querySelectorAll<HTMLElement>('[data-solo]'))
    el.hidden = !el.dataset.solo!.split(' ').includes(fase);
  document.querySelector<HTMLElement>('#respuestas')!.hidden = fase !== 'lectura';
  if (!cambia) return;

  // El botón pulsado desaparece al cambiar de fase: el foco pasa al título del panel nuevo.
  escena.querySelector<HTMLElement>(`.panel [data-solo="${fase}"] h2`)!.focus({ preventScroll: true });
  // Si el dibujo y el panel no caben a la vez, se sube la escena al borde de la pantalla.
  const { top, bottom } = escena.getBoundingClientRect();
  if (top < 0 || bottom > innerHeight) escena.scrollIntoView();
}

/** Rellena el panel de src/components/Lectura.astro. Sin apuntes, su apartado no se ve. */
export function escribirLectura(
  escena: Element,
  lectura: { criterio: string; explicacion: string; objecion: string },
  apuntes: readonly string[],
) {
  for (const parte of ['criterio', 'explicacion', 'objecion'] as const)
    escena.querySelector(`.${parte}`)!.textContent = lectura[parte];
  escena.querySelector<HTMLElement>('.apuntes')!.hidden = apuntes.length === 0;
  escena.querySelector('.apuntes ul')!.replaceChildren(
    ...apuntes.map((t) => Object.assign(document.createElement('li'), { textContent: t })),
  );
}

/** Deja un paso como al entrar en él: con sus opciones y sin resultado. */
export function prepararPaso(panel: Element) {
  panel.querySelector<HTMLElement>('.respuestas-paso')!.hidden = false;
  panel.querySelector('.cuenta')!.textContent = '';
  panel.querySelector<HTMLElement>('.continuar')!.hidden = true;
}

/** Cierra un paso: explica lo que ha pasado y enseña el botón para seguir, siempre a la vista. */
export function resolverPaso(panel: Element, resultado: string) {
  panel.querySelector<HTMLElement>('.respuestas-paso')!.hidden = true;
  panel.querySelector('.cuenta')!.textContent = resultado;
  const continuar = panel.querySelector<HTMLElement>('.continuar')!;
  continuar.hidden = false;
  continuar.querySelector('button')!.focus({ preventScroll: true });
  continuar.scrollIntoView({ block: 'nearest' });
}
