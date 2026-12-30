# Gabinete

### 👉 [vthot4.github.io/gabinete](https://vthot4.github.io/gabinete/)

Experimentos mentales para hacer con las manos: apuestas, pruebas y ves si tu respuesta aguanta.
Hecho con [Astro](https://astro.build), sin servidor y sin guardar datos.

## En local

```sh
npm install
npm run dev      # http://localhost:4321/gabinete/
npm run build    # genera el sitio en dist/
npm run check    # comprueba tipos y frontmatter
npm test         # prueba las reglas de los experimentos
```

## Añadir un experimento

1. **Textos:** `src/content/experimentos/<id>.md`. El frontmatter lleva `titulo`, `pregunta`, `resumen`, `orden` y,
   si hay entrada en el Diario, `diario`. El cuerpo es «Qué dijeron otros» y aparece al terminar el experimento.
2. **Experimento:** `src/experimentos/<nombre>/`, con `reglas.ts` (lógica sin DOM, con sus pruebas),
   `escena.ts` (interacción) y `Escena.astro` (marcado y estilos). `src/lib/fases.ts` cambia de fase y muestra
   «Qué dijeron otros» en la última, `lectura`. Los estilos comunes están en `src/styles/escena.css`.
3. **Página:** `src/pages/<id>.astro`, que une los dos. Así cada página carga solo su código.
4. **Dibujo de portada:** en `src/pages/index.astro`.

## Publicar

Cada `git push` a `main` publica el sitio en GitHub Pages (`.github/workflows/`).
