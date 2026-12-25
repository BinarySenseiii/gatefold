import { Blank, BlankRows } from '@/ui/blank';

export default function Loading() {
  return (
    <div className="gutter pt-2">
      <div className="flex items-center gap-8">
        <Blank className="size-36 rounded-full" />
        <div className="flex-1">
          <Blank className="h-9 w-2/5" />
          <Blank className="mt-3 h-4 w-32" />
        </div>
      </div>
      <div className="mt-12">
        <BlankRows />
      </div>
    </div>
  );
}
