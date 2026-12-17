import { clsx } from 'clsx';
import { twMerge } from 'tailwind-merge';

// Joins class names; when two Tailwind classes conflict, the later one wins.
export const cn = (...classes) => twMerge(clsx(classes));
