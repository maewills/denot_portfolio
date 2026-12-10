/**
 * Plate and chapter numbers, as a book sets them: the Selected Work book's
 * plates (folio), a study's chapters (case-study) and the chapters of the
 * Work, Art and About pages all count this way.
 */

const NUMERALS: [number, string][] = [
  [1000, "M"],
  [900, "CM"],
  [500, "D"],
  [400, "CD"],
  [100, "C"],
  [90, "XC"],
  [50, "L"],
  [40, "XL"],
  [10, "X"],
  [9, "IX"],
  [5, "V"],
  [4, "IV"],
  [1, "I"],
];

/** Plate and chapter numbers are set in roman numerals; nought and less is
 *  left blank, as a book has no numeral for it. */
export function roman(value: number): string {
  let rest = Math.max(0, Math.floor(value));
  let out = "";
  for (const [amount, numeral] of NUMERALS) {
    while (rest >= amount) {
      out += numeral;
      rest -= amount;
    }
  }
  return out;
}
