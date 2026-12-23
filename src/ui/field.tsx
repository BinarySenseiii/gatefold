import { clsx } from 'clsx';
import { useId, type ComponentProps } from 'react';

type Props = ComponentProps<'input'> & { label: string; error?: string; hint?: string };

export const inputStyle =
  'w-full border-0 border-b border-[#4a4a4a] bg-transparent py-2.5 text-lg text-ink outline-none transition-colors placeholder:text-dust/70 hover:border-dust focus:border-ivory aria-invalid:border-fault';

export function Field({ label, error, hint, className, ...props }: Props) {
  const id = useId();
  const note = error ?? hint;
  return (
    <div className={className}>
      <label htmlFor={id} className="block text-sm text-dust">
        {label}
      </label>
      <input
        id={id}
        className={inputStyle}
        aria-invalid={error ? true : undefined}
        aria-describedby={note ? `${id}-note` : undefined}
        {...props}
      />
      {note && (
        <p id={`${id}-note`} className={clsx('mt-2 text-sm', error ? 'text-fault' : 'text-dust')}>
          {note}
        </p>
      )}
    </div>
  );
}
