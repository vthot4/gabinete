import { defineConfig } from 'astro/config';

// GitHub Pages publica el sitio en https://<usuario>.github.io/<repositorio>/.
export default defineConfig({
  site: 'https://vthot4.github.io',
  base: '/gabinete',
  trailingSlash: 'always',
});
