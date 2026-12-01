// Shared building blocks for the logged-in app pages.
// Brand color: blue-600. Success: emerald. Danger: red. Warning: amber. Neutral: slate.
import Icon from '@/Components/Icon';
import { Link } from '@inertiajs/react';

const cx = (...c) => c.filter(Boolean).join(' ');

const variants = {
    primary: 'bg-blue-600 text-white shadow-sm hover:bg-blue-700 focus-visible:ring-blue-500',
    success: 'bg-emerald-600 text-white shadow-sm hover:bg-emerald-700 focus-visible:ring-emerald-500',
    danger: 'bg-red-600 text-white shadow-sm hover:bg-red-700 focus-visible:ring-red-500',
    dangerSoft: 'bg-white text-red-600 ring-1 ring-inset ring-red-200 hover:bg-red-50 focus-visible:ring-red-500',
    secondary: 'bg-white text-gray-700 ring-1 ring-inset ring-gray-300 shadow-sm hover:bg-gray-50 focus-visible:ring-blue-500',
    ghost: 'text-gray-600 hover:bg-gray-100 hover:text-gray-900 focus-visible:ring-blue-500',
};

const sizes = {
    sm: 'gap-1.5 rounded-lg px-3 py-1.5 text-xs',
    md: 'gap-2 rounded-lg px-4 py-2 text-sm',
    lg: 'gap-2 rounded-xl px-5 py-2.5 text-sm',
};

export function Button({
    variant = 'primary',
    size = 'md',
    icon,
    href,
    loading = false,
    disabled,
    className = '',
    children,
    ...props
}) {
    const classes = cx(
        'inline-flex items-center justify-center whitespace-nowrap font-semibold transition focus:outline-none focus-visible:ring-2 focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-60',
        variants[variant],
        sizes[size],
        className,
    );
    const iconEl = loading ? (
        <svg className="h-4 w-4 animate-spin" viewBox="0 0 24 24" fill="none">
            <circle cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="3" className="opacity-25" />
            <path d="M22 12a10 10 0 0 1-10 10" stroke="currentColor" strokeWidth="3" strokeLinecap="round" />
        </svg>
    ) : (
        icon && <Icon name={icon} className={size === 'sm' ? 'h-3.5 w-3.5' : 'h-4 w-4'} strokeWidth={2} />
    );

    if (href) {
        return (
            <Link href={href} className={classes} {...props}>
                {iconEl}
                {children}
            </Link>
        );
    }
    return (
        <button type="button" className={classes} disabled={disabled || loading} {...props}>
            {iconEl}
            {children}
        </button>
    );
}

export function Card({ className = '', children }) {
    return <div className={cx('rounded-2xl border border-gray-200 bg-white shadow-sm', className)}>{children}</div>;
}

export function CardHeader({ title, subtitle, icon, action }) {
    return (
        <div className="flex items-center justify-between gap-4 border-b border-gray-100 px-5 py-4">
            <div className="flex min-w-0 items-center gap-3">
                {icon && (
                    <span className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-blue-50 text-blue-600">
                        <Icon name={icon} className="h-5 w-5" />
                    </span>
                )}
                <div className="min-w-0">
                    <h3 className="truncate font-semibold text-gray-900">{title}</h3>
                    {subtitle && <p className="truncate text-sm text-gray-500">{subtitle}</p>}
                </div>
            </div>
            {action}
        </div>
    );
}

export function PageHeader({ title, subtitle, icon, back, actions }) {
    return (
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex items-center gap-4">
                {back && (
                    <Link
                        href={back}
                        className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-gray-200 bg-white text-gray-500 shadow-sm transition hover:text-gray-900"
                        aria-label="Back"
                    >
                        <Icon name="arrowLeft" className="h-5 w-5" />
                    </Link>
                )}
                {icon && !back && (
                    <span className="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-blue-600 to-blue-700 text-white shadow-sm">
                        <Icon name={icon} className="h-6 w-6" />
                    </span>
                )}
                <div>
                    <h1 className="text-xl font-bold text-gray-900 sm:text-2xl">{title}</h1>
                    {subtitle && <p className="mt-0.5 text-sm text-gray-500">{subtitle}</p>}
                </div>
            </div>
            {actions && <div className="flex flex-wrap items-center gap-2">{actions}</div>}
        </div>
    );
}

export function Field({ label, htmlFor, error, hint, required, children, className = '' }) {
    return (
        <div className={className}>
            {label && (
                <label htmlFor={htmlFor} className="mb-1.5 block text-sm font-medium text-gray-700">
                    {label}
                    {required && <span className="ms-0.5 text-red-500">*</span>}
                </label>
            )}
            {children}
            {error ? (
                <p className="mt-1.5 flex items-center gap-1 text-sm text-red-600">
                    <Icon name="warning" className="h-4 w-4 shrink-0" />
                    {error}
                </p>
            ) : (
                hint && <p className="mt-1.5 text-xs text-gray-500">{hint}</p>
            )}
        </div>
    );
}

const control = (error) =>
    cx(
        'block w-full rounded-lg border bg-white text-sm text-gray-900 shadow-sm transition placeholder:text-gray-400 focus:outline-none focus:ring-2',
        error
            ? 'border-red-300 focus:border-red-500 focus:ring-red-500/20'
            : 'border-gray-300 focus:border-blue-500 focus:ring-blue-500/20',
    );

export function Input({ error, icon, className = '', ...props }) {
    if (!icon) return <input className={cx(control(error), className)} {...props} />;
    return (
        <div className="relative">
            <span className="pointer-events-none absolute inset-y-0 left-0 flex items-center pl-3 text-gray-400">
                <Icon name={icon} className="h-4 w-4" />
            </span>
            <input className={cx(control(error), 'pl-9', className)} {...props} />
        </div>
    );
}

export function Select({ error, className = '', children, ...props }) {
    return (
        <select className={cx(control(error), className)} {...props}>
            {children}
        </select>
    );
}

export function Textarea({ error, className = '', ...props }) {
    return <textarea className={cx(control(error), className)} {...props} />;
}

export function EmptyState({ icon = 'calendar', title, text, action }) {
    return (
        <div className="flex flex-col items-center px-6 py-14 text-center">
            <span className="inline-flex h-14 w-14 items-center justify-center rounded-full bg-slate-100 text-slate-400">
                <Icon name={icon} className="h-7 w-7" />
            </span>
            <p className="mt-4 font-semibold text-gray-900">{title}</p>
            {text && <p className="mt-1 max-w-sm text-sm text-gray-500">{text}</p>}
            {action && <div className="mt-5">{action}</div>}
        </div>
    );
}

export function Alert({ tone = 'info', children }) {
    const t = {
        info: ['bg-blue-50 text-blue-800 ring-blue-100', 'info'],
        warning: ['bg-amber-50 text-amber-800 ring-amber-100', 'warning'],
        danger: ['bg-red-50 text-red-800 ring-red-100', 'xCircle'],
        success: ['bg-emerald-50 text-emerald-800 ring-emerald-100', 'check'],
    }[tone];
    return (
        <div className={cx('flex gap-2 rounded-lg p-3 text-sm ring-1', t[0])}>
            <Icon name={t[1]} className="mt-0.5 h-4 w-4 shrink-0" />
            <div>{children}</div>
        </div>
    );
}

export function Avatar({ name = '', className = 'h-9 w-9 text-xs' }) {
    const initials = name
        .split(' ')
        .filter(Boolean)
        .map((p) => p[0])
        .slice(0, 2)
        .join('')
        .toUpperCase();
    return (
        <span
            className={cx(
                'inline-flex shrink-0 items-center justify-center rounded-full bg-blue-100 font-semibold text-blue-700',
                className,
            )}
        >
            {initials}
        </span>
    );
}
