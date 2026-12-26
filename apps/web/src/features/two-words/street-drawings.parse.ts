import { z } from "zod";

/** The drawings of the street as SVG text. `heads` are without eyes, which the painter draws. */
export type DrawingTexts = z.infer<typeof drawingsSchema>;

export function parseDrawings(input: unknown): DrawingTexts {
  return drawingsSchema.parse(input);
}

const text = z.string().min(1);

const drawingsSchema = z.object({
  lots: z.array(text).length(8),
  tuk: text,
  scooter: text,
  cart: text,
  duck: text,
  stool: text,
  palm: text,
  cloud: text,
  pole: text,
  mango: text,
  banana: text,
  tee: text,
  heads: z.object({ cat: text, elephant: text, dog: text }),
});
