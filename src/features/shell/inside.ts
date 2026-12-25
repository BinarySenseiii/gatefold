'use client';

import { usePathname } from 'next/navigation';
import { isInside } from './places';

export const useInside = () => isInside(usePathname());
