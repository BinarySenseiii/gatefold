'use client';

import { usePathname } from 'next/navigation';
import { isInside } from '@/ui/turn/turn';

export const useInside = () => isInside(usePathname());
