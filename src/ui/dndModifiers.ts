import type { Modifier } from '@dnd-kit/core';

/** Nur vertikal ziehen (spart das Paket @dnd-kit/modifiers). */
export const restrictToVerticalAxis: Modifier = ({ transform }) => ({ ...transform, x: 0 });
