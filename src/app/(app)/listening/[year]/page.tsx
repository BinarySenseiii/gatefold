import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { YearPage } from '@/features/listening/year-page';
import { readYear } from '@/features/listening/year-dates';
import { PhoneTop } from '@/features/shell/nav';

type Props = { params: Promise<{ year: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const year = readYear((await params).year, new Date());
  return { title: year ? `Your ${year} in music` : 'Not found' };
}

export default async function Page({ params }: Props) {
  const year = readYear((await params).year, new Date());
  if (!year) notFound();
  return (
    <>
      <PhoneTop />
      <YearPage year={year} />
    </>
  );
}
