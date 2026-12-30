import { defineCollection } from 'astro:content';
import { glob } from 'astro/loaders';
import { z } from 'astro/zod';

const experimentos = defineCollection({
  loader: glob({ pattern: '*.md', base: './src/content/experimentos' }),
  schema: z.object({
    titulo: z.string(),
    pregunta: z.string(),
    resumen: z.string(),
    orden: z.number().int(),
    /** Entrada del Diario de un aprendiz sobre el mismo tema. */
    diario: z.object({ titulo: z.string(), url: z.url() }).optional(),
  }),
});

export const collections = { experimentos };
