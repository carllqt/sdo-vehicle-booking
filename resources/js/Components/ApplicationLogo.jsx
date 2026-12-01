import Icon from '@/Components/Icon';

// SDO Ilagan Vehicle Booking brand mark. Pass showText to render the wordmark beside it.
export default function ApplicationLogo({ className = '', showText = false, size = 'h-9 w-9' }) {
    return (
        <span className={'inline-flex items-center gap-2.5 ' + className}>
            <span
                className={
                    'inline-flex shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-blue-600 to-blue-800 text-white shadow-sm ' +
                    size
                }
            >
                <Icon name="truck" className="h-3/5 w-3/5" strokeWidth={1.8} />
            </span>
            {showText && (
                <span className="leading-tight">
                    <span className="block text-sm font-bold text-gray-900">SDO Ilagan</span>
                    <span className="block text-xs font-medium text-gray-500">Vehicle Booking</span>
                </span>
            )}
        </span>
    );
}
