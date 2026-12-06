/**
 * A number held between two bounds, 0 and 1 unless told otherwise: the
 * book's page turn, the title's flight, the bio page's parallax and the
 * seasons' colours all lean on it. In a module of its own, importing nothing,
 * so every layer can read it.
 */
export const clamp = (value: number, low = 0, high = 1): number => Math.min(high, Math.max(low, value));
