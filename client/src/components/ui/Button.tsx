import { cva, type VariantProps } from 'class-variance-authority';
import { LoaderCircle } from 'lucide-react';
import type { ButtonHTMLAttributes, ReactNode } from 'react';
import { Link, type LinkProps } from 'react-router-dom';
import { cn } from '@/lib/cn';

export const buttonStyles = cva(
  'inline-flex items-center justify-center gap-2 rounded-lg font-semibold whitespace-nowrap transition-colors disabled:cursor-not-allowed disabled:opacity-55',
  {
    variants: {
      variant: {
        primary: 'bg-rani-600 text-white hover:bg-rani-700',
        secondary: 'border border-line bg-panel text-ink hover:border-rani-500 hover:text-rani-700',
        ghost: 'text-rani-700 hover:bg-rani-50',
        danger: 'border border-danger-600 bg-panel text-danger-600 hover:bg-danger-100',
      },
      size: { medium: 'min-h-10 px-4 py-1.5', small: 'min-h-8 px-3 text-sm', icon: 'size-9 shrink-0' },
    },
    defaultVariants: { variant: 'primary', size: 'medium' },
  },
);

type Look = VariantProps<typeof buttonStyles>;

interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement>, Look {
  isBusy?: boolean;
  icon?: ReactNode;
}

export const Button = ({ variant, size, isBusy, icon, className, children, disabled, type = 'button', ...rest }: ButtonProps) => (
  <button type={type} className={cn(buttonStyles({ variant, size }), className)} disabled={disabled || isBusy} aria-busy={isBusy} {...rest}>
    {isBusy ? <LoaderCircle className="size-4 animate-spin" aria-hidden /> : icon}
    {children}
  </button>
);

export const LinkButton = ({ variant, size, icon, className, children, ...rest }: LinkProps & Look & { icon?: ReactNode }) => (
  <Link className={cn(buttonStyles({ variant, size }), className)} {...rest}>
    {icon}
    {children}
  </Link>
);

/** A small button with only an icon; the label is read by screen readers and shown as a tooltip. */
export const IconButton = ({ label, icon, className, ...rest }: Omit<ButtonProps, 'children' | 'size'> & { label: string }) => (
  <Button variant="ghost" size="icon" aria-label={label} title={label} icon={icon} className={cn('text-muted hover:text-rani-700', className)} {...rest} />
);
