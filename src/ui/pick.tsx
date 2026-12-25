'use client';

import {
  Select,
  SelectArrow,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { cn } from '@/lib/utils';

const ANY = 'any-value';
const inward = (value: string) => value || ANY;
const outward = (value: string) => (value === ANY ? '' : value);

type Props<Value extends string> = {
  label: string;
  value: Value;
  onChange: (value: Value) => void;
  options: readonly (readonly [Value, string])[];
  plain?: Value;
  says?: (value: Value) => string;
};

export function Pick<Value extends string>({
  label,
  value,
  onChange,
  options,
  plain,
  says,
}: Props<Value>) {
  return (
    <Select value={inward(value)} onValueChange={(next) => onChange(outward(next) as Value)}>
      <SelectTrigger
        aria-label={label}
        className={cn(
          plain !== undefined && value !== plain && 'bg-ink text-room hover:bg-ink/88',
          says &&
            'inline h-auto rounded-sm bg-transparent px-0 text-left text-[length:inherit] leading-[inherit] whitespace-normal text-label underline underline-offset-4 hover:bg-transparent hover:decoration-2',
        )}
      >
        <SelectValue>{says?.(value)}</SelectValue>
        {!says && <SelectArrow />}
      </SelectTrigger>
      <SelectContent>
        {options.map(([option, text]) => (
          <SelectItem key={option} value={inward(option)}>
            {text}
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  );
}
