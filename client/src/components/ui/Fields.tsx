import { forwardRef, type InputHTMLAttributes, type ReactNode, type SelectHTMLAttributes, type TextareaHTMLAttributes, useId } from 'react';
import { cn } from '@/lib/cn';
import type { Option } from '@/lib/options';

interface FieldInfo {
  label: string;
  hint?: string;
  error?: string;
  /** Keeps the label for screen readers only, for example in a filter row. */
  isLabelHidden?: boolean;
  className?: string;
}

const controlStyles =
  'w-full rounded-lg border border-line bg-panel px-3 py-2 text-ink placeholder:text-muted/80 focus:border-rani-600 aria-invalid:border-danger-600 disabled:bg-surface';

const Field = ({ id, label, hint, error, isLabelHidden, className, children }: FieldInfo & { id: string; children: ReactNode }) => (
  <div className={cn('min-w-0', className)}>
    <label htmlFor={id} className={isLabelHidden ? 'sr-only' : 'mb-1 block text-sm font-semibold'}>
      {label}
    </label>
    {children}
    {(error ?? hint) && (
      <p id={`${id}-note`} role={error ? 'alert' : undefined} className={cn('mt-1 text-sm', error ? 'text-danger-600' : 'text-muted')}>
        {error ?? hint}
      </p>
    )}
  </div>
);

const describe = (id: string, { hint, error }: FieldInfo) => ({
  id,
  'aria-invalid': Boolean(error),
  'aria-describedby': error || hint ? `${id}-note` : undefined,
});

type TextFieldProps = FieldInfo & Omit<InputHTMLAttributes<HTMLInputElement>, 'className'>;

export const TextField = forwardRef<HTMLInputElement, TextFieldProps>(({ label, hint, error, isLabelHidden, className, ...rest }, ref) => {
  const id = useId();
  const info = { label, hint, error, isLabelHidden, className };
  return (
    <Field id={id} {...info}>
      <input ref={ref} className={controlStyles} {...describe(id, info)} {...rest} />
    </Field>
  );
});
TextField.displayName = 'TextField';

type TextAreaFieldProps = FieldInfo & Omit<TextareaHTMLAttributes<HTMLTextAreaElement>, 'className'>;

export const TextAreaField = forwardRef<HTMLTextAreaElement, TextAreaFieldProps>(
  ({ label, hint, error, isLabelHidden, className, rows = 3, ...rest }, ref) => {
    const id = useId();
    const info = { label, hint, error, isLabelHidden, className };
    return (
      <Field id={id} {...info}>
        <textarea ref={ref} rows={rows} className={controlStyles} {...describe(id, info)} {...rest} />
      </Field>
    );
  },
);
TextAreaField.displayName = 'TextAreaField';

type SelectFieldProps = FieldInfo &
  Omit<SelectHTMLAttributes<HTMLSelectElement>, 'className'> & { options: Option[]; emptyLabel?: string };

export const SelectField = forwardRef<HTMLSelectElement, SelectFieldProps>(
  ({ label, hint, error, isLabelHidden, className, options, emptyLabel, ...rest }, ref) => {
    const id = useId();
    const info = { label, hint, error, isLabelHidden, className };
    return (
      <Field id={id} {...info}>
        <select ref={ref} className={controlStyles} {...describe(id, info)} {...rest}>
          {emptyLabel !== undefined && <option value="">{emptyLabel}</option>}
          {options.map(({ value, label: text }) => (
            <option key={value} value={value}>
              {text}
            </option>
          ))}
        </select>
      </Field>
    );
  },
);
SelectField.displayName = 'SelectField';

type CheckboxFieldProps = { label: string; hint?: string } & InputHTMLAttributes<HTMLInputElement>;

export const CheckboxField = forwardRef<HTMLInputElement, CheckboxFieldProps>(({ label, hint, className, ...rest }, ref) => (
  <label className={cn('flex items-start gap-3', className)}>
    <input ref={ref} type="checkbox" className="mt-1 size-4 shrink-0 accent-rani-600" {...rest} />
    <span>
      <span className="font-medium">{label}</span>
      {hint && <span className="block text-sm text-muted">{hint}</span>}
    </span>
  </label>
));
CheckboxField.displayName = 'CheckboxField';
