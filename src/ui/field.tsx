import { useId, type ComponentProps } from 'react';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { cn } from '@/lib/utils';

type Props = ComponentProps<'input'> & { label: string; error?: string; hint?: string };

export function Field({ label, error, hint, className, ...props }: Props) {
  const id = useId();
  const note = error ?? hint;
  return (
    <div className={className}>
      <Label htmlFor={id} className="block text-sm text-dust">
        {label}
      </Label>
      <Input
        id={id}
        aria-invalid={error ? true : undefined}
        aria-describedby={note ? `${id}-note` : undefined}
        {...props}
      />
      {note && (
        <p id={`${id}-note`} className={cn('mt-2 text-sm', error ? 'text-fault' : 'text-dust')}>
          {note}
        </p>
      )}
    </div>
  );
}
