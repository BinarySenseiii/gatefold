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

/** Radix keeps the empty string for "nothing picked", and ours means "any". */
const ANY = 'any-value';
const inward = (value: string) => value || ANY;
const outward = (value: string) => (value === ANY ? '' : value);

type Props<Value extends string> = {
  label: string;
  value: Value;
  onChange: (value: Value) => void;
  options: readonly (readonly [Value, string])[];
  /** The answer that changes nothing. Any other one is lit. */
  plain?: Value;
  /** Set in the middle of a sentence, and reads as part of it. */
  inline?: boolean;
};

export function Pick<Value extends string>({
  label,
  value,
  onChange,
  options,
  plain,
  inline,
}: Props<Value>) {
  return (
    <Select value={inward(value)} onValueChange={(next) => onChange(outward(next) as Value)}>
      <SelectTrigger
        aria-label={label}
        className={cn(
          plain !== undefined && value !== plain && 'text-label',
          inline &&
            'inline h-auto text-left text-[length:inherit] leading-[inherit] whitespace-normal text-label underline decoration-label/40 decoration-2 underline-offset-[5px] hover:text-label hover:decoration-label data-[state=open]:text-label',
        )}
      >
        <SelectValue />
        {!inline && <SelectArrow />}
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
