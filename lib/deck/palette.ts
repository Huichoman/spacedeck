/** The curated colors a Space, a folder or a monogram can take. Their values are in globals.css. */
export const COLORS = ["slate", "sky", "mint", "sage", "sand", "peach", "rose", "lilac"] as const;

export type Color = (typeof COLORS)[number];

export function toColor(name: string): Color {
  return (COLORS as readonly string[]).includes(name) ? (name as Color) : "slate";
}

/** A stable color for a link without an icon of its own, so a grid of monograms is not one color. */
export function colorFor(text: string): Color {
  let sum = 0;
  for (const character of text) sum = (sum * 31 + character.codePointAt(0)!) % 9973;
  return COLORS[sum % COLORS.length];
}
