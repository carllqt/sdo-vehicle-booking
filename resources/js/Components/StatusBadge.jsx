const styles = {
    pending: 'bg-yellow-100 text-yellow-800',
    approved: 'bg-green-100 text-green-800',
    rejected: 'bg-red-100 text-red-800',
    cancelled: 'bg-gray-100 text-gray-700',
    completed: 'bg-blue-100 text-blue-800',
    available: 'bg-green-100 text-green-800',
    maintenance: 'bg-yellow-100 text-yellow-800',
    inactive: 'bg-gray-100 text-gray-700',
};

export default function StatusBadge({ status }) {
    return (
        <span
            className={
                'inline-flex rounded-full px-2.5 py-0.5 text-xs font-semibold capitalize ' +
                (styles[status] ?? 'bg-gray-100 text-gray-700')
            }
        >
            {status}
        </span>
    );
}

export function formatDateTime(value) {
    if (!value) return '';
    const d = new Date(value.replace(' ', 'T'));
    if (isNaN(d)) return value;
    return d.toLocaleString('en-PH', {
        month: 'short',
        day: 'numeric',
        year: 'numeric',
        hour: 'numeric',
        minute: '2-digit',
    });
}
