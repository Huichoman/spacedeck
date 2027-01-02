import { createElement } from "react";
import { iconFor } from "./icons";

export function DeckIcon({ name, className }: { name: string; className?: string }) {
  // `iconFor` picks one of a fixed set of components; it does not make a new one on each render.
  return createElement(iconFor(name), { "aria-hidden": true, className, strokeWidth: 1.75 });
}
