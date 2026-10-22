'use client';

import { useController, type Control, type FieldPath } from 'react-hook-form';
import type { AssessmentAnswers } from '@fitness/types';
import { cn } from '@/lib/utils';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { type FieldDef, formatOption } from './steps';

const controlClass =
  'flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm ring-offset-background focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2';

export function Field({ control, def }: { control: Control<AssessmentAnswers>; def: FieldDef }) {
  const { field, fieldState } = useController({
    control,
    name: def.name as FieldPath<AssessmentAnswers>,
  });
  const errorId = `${def.name}-error`;
  const label = (
    <Label htmlFor={def.name}>
      {def.label}
      {def.required ? <span className="text-destructive"> *</span> : null}
    </Label>
  );

  function renderControl() {
    switch (def.type) {
      case 'number': {
        const value = field.value as number | undefined;
        return (
          <Input
            id={def.name}
            type="number"
            inputMode="decimal"
            value={value ?? ''}
            onChange={(e) =>
              field.onChange(e.target.value === '' ? undefined : Number(e.target.value))
            }
            onBlur={field.onBlur}
            aria-invalid={Boolean(fieldState.error)}
            aria-describedby={fieldState.error ? errorId : undefined}
          />
        );
      }
      case 'date':
      case 'text': {
        const value = (field.value as string | undefined) ?? '';
        return (
          <Input
            id={def.name}
            type={def.type === 'date' ? 'date' : 'text'}
            value={value}
            onChange={(e) => field.onChange(e.target.value === '' ? undefined : e.target.value)}
            onBlur={field.onBlur}
            aria-invalid={Boolean(fieldState.error)}
            aria-describedby={fieldState.error ? errorId : undefined}
          />
        );
      }
      case 'boolean': {
        return (
          <label className="flex items-center gap-2 text-sm">
            <input
              id={def.name}
              type="checkbox"
              className="h-4 w-4"
              checked={Boolean(field.value)}
              onChange={(e) => field.onChange(e.target.checked)}
              onBlur={field.onBlur}
            />
            <span>{def.label}</span>
          </label>
        );
      }
      case 'select': {
        const numeric = typeof def.options?.[0] === 'number';
        const value = field.value === undefined ? '' : String(field.value);
        return (
          <select
            id={def.name}
            className={cn(controlClass)}
            value={value}
            onChange={(e) => {
              const raw = e.target.value;
              field.onChange(raw === '' ? undefined : numeric ? Number(raw) : raw);
            }}
            onBlur={field.onBlur}
            aria-invalid={Boolean(fieldState.error)}
            aria-describedby={fieldState.error ? errorId : undefined}
          >
            <option value="">Select…</option>
            {def.options?.map((opt) => (
              <option key={String(opt)} value={String(opt)}>
                {formatOption(opt)}
              </option>
            ))}
          </select>
        );
      }
      case 'multiselect': {
        const selected = (field.value as string[] | undefined) ?? [];
        const toggle = (opt: string) => {
          field.onChange(
            selected.includes(opt) ? selected.filter((v) => v !== opt) : [...selected, opt],
          );
        };
        return (
          <div className="flex flex-wrap gap-2">
            {def.options?.map((opt) => {
              const key = String(opt);
              const active = selected.includes(key);
              return (
                <button
                  key={key}
                  type="button"
                  onClick={() => toggle(key)}
                  aria-pressed={active}
                  className={cn(
                    'rounded-md border px-3 py-1.5 text-sm',
                    active
                      ? 'border-primary bg-primary text-primary-foreground'
                      : 'border-input bg-background hover:bg-accent',
                  )}
                >
                  {formatOption(opt)}
                </button>
              );
            })}
          </div>
        );
      }
    }
  }

  return (
    <div className="space-y-2">
      {def.type === 'boolean' ? null : label}
      {renderControl()}
      {fieldState.error ? (
        <p id={errorId} role="alert" className="text-sm text-destructive">
          {fieldState.error.message}
        </p>
      ) : null}
    </div>
  );
}
