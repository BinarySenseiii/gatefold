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
          plain !== undefined && value !== plain && 'text-label',
          says &&
            'inline h-auto text-left text-[length:inherit] leading-[inherit] whitespace-normal decoration-2 underline-offset-[7px] hover:decoration-4',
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
