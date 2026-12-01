import Icon from '@/Components/Icon';

const styles = {
    pending: ['bg-amber-50 text-amber-700 ring-amber-200', 'clock', 'Pending'],
    approved: ['bg-emerald-50 text-emerald-700 ring-emerald-200', 'check', 'Approved'],
    rejected: ['bg-red-50 text-red-700 ring-red-200', 'xCircle', 'Rejected'],
    cancelled: ['bg-slate-100 text-slate-600 ring-slate-200', 'ban', 'Cancelled'],
    completed: ['bg-blue-50 text-blue-700 ring-blue-200', 'checkBadge', 'Completed'],
    available: ['bg-emerald-50 text-emerald-700 ring-emerald-200', 'check', 'Available'],
    maintenance: ['bg-amber-50 text-amber-700 ring-amber-200', 'wrench', 'Maintenance'],
    inactive: ['bg-slate-100 text-slate-600 ring-slate-200', 'ban', 'Inactive'],
};

export default function StatusBadge({ status, size = 'sm' }) {
    const [cls, icon, label] = styles[status] ?? ['bg-slate-100 text-slate-600 ring-slate-200', 'info', status];
    return (
        <span
            className={
                'inline-flex items-center gap-1 whitespace-nowrap rounded-full font-semibold ring-1 ring-inset ' +
                (size === 'lg' ? 'px-3 py-1 text-sm ' : 'px-2 py-0.5 text-xs ') +
                cls
            }
        >
            <Icon name={icon} className={size === 'lg' ? 'h-4 w-4' : 'h-3.5 w-3.5'} strokeWidth={2} />
            {label}
        </span>
    );
}

const parse = (value) => new Date(String(value).replace(' ', 'T'));

export function formatDateTime(value) {
    if (!value) return '';
    const d = parse(value);
    if (isNaN(d)) return value;
    return d.toLocaleString('en-PH', {
        month: 'short',
        day: 'numeric',
        year: 'numeric',
        hour: 'numeric',
        minute: '2-digit',
    });
}

export function formatDate(value) {
    const d = parse(value);
    return isNaN(d) ? '' : d.toLocaleDateString('en-PH', { weekday: 'short', month: 'short', day: 'numeric', year: 'numeric' });
}

export function formatTime(value) {
    const d = parse(value);
    return isNaN(d) ? '' : d.toLocaleTimeString('en-PH', { hour: 'numeric', minute: '2-digit' });
}

// "9 hrs", "2 days 3 hrs"
export function formatDuration(from, to) {
    const ms = parse(to) - parse(from);
    if (!(ms > 0)) return '';
    const totalH = Math.round(ms / 36e5);
    const days = Math.floor(totalH / 24);
    const hrs = totalH % 24;
    return [days && `${days} day${days > 1 ? 's' : ''}`, hrs && `${hrs} hr${hrs > 1 ? 's' : ''}`]
        .filter(Boolean)
        .join(' ') || 'under 1 hr';
}
