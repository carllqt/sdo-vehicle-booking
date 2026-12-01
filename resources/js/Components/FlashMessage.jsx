import Icon from '@/Components/Icon';
import { usePage } from '@inertiajs/react';
import { useEffect, useState } from 'react';

// Toast for session flash messages. Each new page response re-shows it; it hides itself after a few seconds.
export default function FlashMessage() {
    const { flash } = usePage().props;
    const [toast, setToast] = useState(null);

    useEffect(() => {
        if (flash?.success) setToast({ tone: 'success', text: flash.success });
        else if (flash?.error) setToast({ tone: 'error', text: flash.error });
        else return;
        const t = setTimeout(() => setToast(null), flash?.error ? 7000 : 4000);
        return () => clearTimeout(t);
    }, [flash]);

    if (!toast) return null;

    const ok = toast.tone === 'success';
    return (
        <div className="pointer-events-none fixed inset-x-0 top-20 z-50 flex justify-center px-4 sm:justify-end sm:px-6">
            <div
                role="status"
                className={
                    'pointer-events-auto flex w-full max-w-sm items-start gap-3 rounded-xl border bg-white p-4 shadow-lg animate-[toast-in_.25s_ease-out] ' +
                    (ok ? 'border-emerald-200' : 'border-red-200')
                }
            >
                <span
                    className={
                        'inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-full ' +
                        (ok ? 'bg-emerald-100 text-emerald-600' : 'bg-red-100 text-red-600')
                    }
                >
                    <Icon name={ok ? 'check' : 'warning'} className="h-5 w-5" />
                </span>
                <p className="flex-1 pt-1 text-sm font-medium text-gray-800">{toast.text}</p>
                <button
                    type="button"
                    onClick={() => setToast(null)}
                    className="rounded-md p-1 text-gray-400 hover:bg-gray-100 hover:text-gray-600"
                    aria-label="Dismiss"
                >
                    <Icon name="x" className="h-4 w-4" />
                </button>
            </div>
        </div>
    );
}
