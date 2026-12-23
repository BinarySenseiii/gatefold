import { clsx, type ClassValue } from 'clsx';
import { extendTailwindMerge } from 'tailwind-merge';

/** Taught our two corner names, so a later class can replace an earlier one. */
const merge = extendTailwindMerge({ extend: { theme: { radius: ['cut', 'press'] } } });

export const cn = (...classes: ClassValue[]) => merge(clsx(classes));
