import { Blank, BlankRows } from '@/ui/blank';

export default function Loading() {
  return (
    <div className="gutter pt-28 md:pt-52">
      <Blank className="h-20 w-2/3 md:h-28" />
      <Blank className="mt-6 h-4 w-48" />
      <div className="mt-20">
        <BlankRows />
      </div>
    </div>
  );
}
