import Icon from '@/Components/Icon';
import Modal from '@/Components/Modal';
import { formatDateTime, formatDuration } from '@/Components/StatusBadge';
import { Alert, Button, Field, Textarea } from '@/Components/UI';
import { router, useForm } from '@inertiajs/react';
import { useState } from 'react';

const quickReasons = [
    'No vehicle available on this schedule',
    'Insufficient details, please refile',
    'Trip not covered by official business',
];

function DialogShell({ icon, tone, title, subtitle, onClose, children, footer }) {
    const tones = {
        green: 'bg-emerald-100 text-emerald-600',
        red: 'bg-red-100 text-red-600',
        blue: 'bg-blue-100 text-blue-600',
        slate: 'bg-slate-100 text-slate-600',
    };
    return (
        <div>
            <div className="flex items-start gap-4 px-6 pt-6">
                <span className={'inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-full ' + tones[tone]}>
                    <Icon name={icon} className="h-6 w-6" />
                </span>
                <div className="min-w-0 flex-1">
                    <h2 className="text-lg font-semibold text-gray-900">{title}</h2>
                    {subtitle && <p className="mt-0.5 text-sm text-gray-500">{subtitle}</p>}
                </div>
                <button
                    type="button"
                    onClick={onClose}
                    className="rounded-lg p-1 text-gray-400 hover:bg-gray-100 hover:text-gray-600"
                    aria-label="Close"
                >
                    <Icon name="x" className="h-5 w-5" />
                </button>
            </div>
            <div className="space-y-4 px-6 py-5">{children}</div>
            <div className="flex flex-col-reverse gap-2 border-t border-gray-100 bg-gray-50 px-6 py-4 sm:flex-row sm:justify-end">
                {footer}
            </div>
        </div>
    );
}

function TripSummary({ booking }) {
    return (
        <div className="rounded-xl border border-gray-200 bg-slate-50 p-4 text-sm">
            <div className="flex items-center gap-2 font-semibold text-gray-900">
                <Icon name="pin" className="h-4 w-4 text-blue-600" />
                {booking.destination}
            </div>
            <div className="mt-2 grid gap-1.5 text-gray-600">
                <span className="flex items-center gap-2">
                    <Icon name="calendar" className="h-4 w-4 text-gray-400" />
                    {formatDateTime(booking.departure_at)} → {formatDateTime(booking.return_at)}
                    <span className="text-gray-400">({formatDuration(booking.departure_at, booking.return_at)})</span>
                </span>
                <span className="flex items-center gap-2">
                    <Icon name="users" className="h-4 w-4 text-gray-400" />
                    {booking.passenger_count} passenger{booking.passenger_count > 1 ? 's' : ''}
                    {booking.requester_name && ` · requested by ${booking.requester_name}`}
                </span>
            </div>
        </div>
    );
}

function ApproveDialog({ booking, vehicles, onClose }) {
    const busy = booking.busy_vehicle_ids ?? [];
    const { data, setData, patch, processing, errors } = useForm({ vehicle_id: '', admin_remarks: '' });
    const selected = vehicles.find((v) => v.id === Number(data.vehicle_id));
    const freeCount = vehicles.filter((v) => !busy.includes(v.id)).length;

    const submit = (e) => {
        e.preventDefault();
        patch(route('bookings.approve', booking.id), { preserveScroll: true, onSuccess: onClose });
    };

    return (
        <form onSubmit={submit}>
            <DialogShell
                icon="check"
                tone="green"
                title="Approve trip request"
                subtitle="Assign a vehicle to confirm this trip."
                onClose={onClose}
                footer={
                    <>
                        <Button variant="secondary" onClick={onClose}>
                            Cancel
                        </Button>
                        <Button type="submit" variant="success" icon="check" loading={processing} disabled={!data.vehicle_id}>
                            Approve trip
                        </Button>
                    </>
                }
            >
                <TripSummary booking={booking} />

                <Field label="Vehicle" required error={errors.vehicle_id}>
                    {vehicles.length === 0 ? (
                        <Alert tone="warning">No vehicles are in service. Set a vehicle to “available” first.</Alert>
                    ) : (
                        <div className="max-h-64 space-y-2 overflow-y-auto pe-1">
                            {vehicles.map((v) => {
                                const isBusy = busy.includes(v.id);
                                const active = Number(data.vehicle_id) === v.id;
                                return (
                                    <label
                                        key={v.id}
                                        className={
                                            'flex items-center gap-3 rounded-xl border p-3 transition ' +
                                            (isBusy
                                                ? 'cursor-not-allowed border-gray-200 bg-gray-50 opacity-60'
                                                : active
                                                  ? 'cursor-pointer border-emerald-500 bg-emerald-50 ring-2 ring-emerald-500/20'
                                                  : 'cursor-pointer border-gray-200 hover:border-gray-300 hover:bg-gray-50')
                                        }
                                    >
                                        <input
                                            type="radio"
                                            name="vehicle_id"
                                            value={v.id}
                                            disabled={isBusy}
                                            checked={active}
                                            onChange={() => setData('vehicle_id', v.id)}
                                            className="sr-only"
                                        />
                                        <span
                                            className={
                                                'inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-lg ' +
                                                (active ? 'bg-emerald-600 text-white' : 'bg-slate-100 text-slate-600')
                                            }
                                        >
                                            <Icon name="truck" className="h-5 w-5" />
                                        </span>
                                        <span className="min-w-0 flex-1">
                                            <span className="block text-sm font-semibold text-gray-900">{v.name}</span>
                                            <span className="block text-xs text-gray-500">
                                                {v.plate_number} · {v.type ? `${v.type} · ` : ''}
                                                {v.capacity} seats
                                            </span>
                                        </span>
                                        {isBusy ? (
                                            <span className="rounded-full bg-gray-200 px-2 py-0.5 text-xs font-medium text-gray-600">
                                                Booked
                                            </span>
                                        ) : (
                                            active && <Icon name="check" className="h-5 w-5 text-emerald-600" strokeWidth={2} />
                                        )}
                                    </label>
                                );
                            })}
                        </div>
                    )}
                </Field>

                {vehicles.length > 0 && freeCount === 0 && (
                    <Alert tone="warning">Every vehicle already has an approved trip in this time window.</Alert>
                )}
                {selected && selected.capacity < booking.passenger_count && (
                    <Alert tone="warning">
                        {selected.name} seats {selected.capacity}, but this trip has {booking.passenger_count} passengers.
                    </Alert>
                )}

                <Field label="Remarks" hint="Optional. The requester will see this." htmlFor="approve_remarks">
                    <Textarea
                        id="approve_remarks"
                        rows={2}
                        value={data.admin_remarks}
                        onChange={(e) => setData('admin_remarks', e.target.value)}
                        placeholder="e.g. Please be at the motorpool by 7:30 AM"
                    />
                </Field>
            </DialogShell>
        </form>
    );
}

function RejectDialog({ booking, onClose }) {
    const { data, setData, patch, processing, errors } = useForm({ admin_remarks: '' });

    const submit = (e) => {
        e.preventDefault();
        patch(route('bookings.reject', booking.id), { preserveScroll: true, onSuccess: onClose });
    };

    return (
        <form onSubmit={submit}>
            <DialogShell
                icon="xCircle"
                tone="red"
                title="Reject trip request"
                subtitle="The requester will see your reason."
                onClose={onClose}
                footer={
                    <>
                        <Button variant="secondary" onClick={onClose}>
                            Cancel
                        </Button>
                        <Button
                            type="submit"
                            variant="danger"
                            icon="xCircle"
                            loading={processing}
                            disabled={!data.admin_remarks.trim()}
                        >
                            Reject request
                        </Button>
                    </>
                }
            >
                <TripSummary booking={booking} />
                <Field label="Reason" required error={errors.admin_remarks} htmlFor="reject_reason">
                    <div className="mb-2 flex flex-wrap gap-1.5">
                        {quickReasons.map((r) => (
                            <button
                                key={r}
                                type="button"
                                onClick={() => setData('admin_remarks', r)}
                                className={
                                    'rounded-full px-2.5 py-1 text-xs font-medium ring-1 ring-inset transition ' +
                                    (data.admin_remarks === r
                                        ? 'bg-red-50 text-red-700 ring-red-200'
                                        : 'bg-white text-gray-600 ring-gray-200 hover:bg-gray-50')
                                }
                            >
                                {r}
                            </button>
                        ))}
                    </div>
                    <Textarea
                        id="reject_reason"
                        rows={3}
                        value={data.admin_remarks}
                        error={errors.admin_remarks}
                        onChange={(e) => setData('admin_remarks', e.target.value)}
                        placeholder="Write a short reason…"
                        autoFocus
                    />
                </Field>
            </DialogShell>
        </form>
    );
}

function ConfirmDialog({ icon, tone, title, text, confirmLabel, confirmVariant, url, onClose }) {
    const [processing, setProcessing] = useState(false);
    const confirm = () =>
        router.patch(url, {}, {
            preserveScroll: true,
            onStart: () => setProcessing(true),
            onFinish: () => setProcessing(false),
            onSuccess: onClose,
        });
    return (
        <DialogShell
            icon={icon}
            tone={tone}
            title={title}
            subtitle={text}
            onClose={onClose}
            footer={
                <>
                    <Button variant="secondary" onClick={onClose}>
                        Go back
                    </Button>
                    <Button variant={confirmVariant} icon={icon} loading={processing} onClick={confirm}>
                        {confirmLabel}
                    </Button>
                </>
            }
        />
    );
}

/**
 * Action buttons for a trip request. Renders only what the current user may do:
 * admins approve / reject pending and complete approved trips; owners cancel pending ones.
 */
export default function BookingActions({ booking, vehicles = [], isAdmin, canCancel, size = 'md', stretch = false }) {
    const [open, setOpen] = useState(null);
    const close = () => setOpen(null);
    const w = stretch ? 'flex-1' : '';

    const buttons = [];
    if (isAdmin && booking.status === 'pending') {
        buttons.push(
            <Button key="a" size={size} variant="success" icon="check" className={w} onClick={() => setOpen('approve')}>
                Approve
            </Button>,
            <Button key="r" size={size} variant="dangerSoft" icon="x" className={w} onClick={() => setOpen('reject')}>
                Reject
            </Button>,
        );
    }
    if (isAdmin && booking.status === 'approved') {
        buttons.push(
            <Button key="c" size={size} variant="primary" icon="checkBadge" className={w} onClick={() => setOpen('complete')}>
                Mark completed
            </Button>,
        );
    }
    if (canCancel && booking.status === 'pending') {
        buttons.push(
            <Button key="x" size={size} variant="secondary" icon="ban" className={w} onClick={() => setOpen('cancel')}>
                Cancel request
            </Button>,
        );
    }

    if (buttons.length === 0) return null;

    return (
        <>
            <div className={'flex gap-2 ' + (stretch ? 'w-full' : 'flex-wrap')}>{buttons}</div>

            <Modal show={open === 'approve'} onClose={close} maxWidth="lg">
                <ApproveDialog booking={booking} vehicles={vehicles} onClose={close} />
            </Modal>
            <Modal show={open === 'reject'} onClose={close} maxWidth="lg">
                <RejectDialog booking={booking} onClose={close} />
            </Modal>
            <Modal show={open === 'complete'} onClose={close} maxWidth="md">
                <ConfirmDialog
                    icon="checkBadge"
                    tone="blue"
                    title="Mark trip as completed?"
                    text={`${booking.destination} · ${formatDateTime(booking.departure_at)}`}
                    confirmLabel="Mark completed"
                    confirmVariant="primary"
                    url={route('bookings.complete', booking.id)}
                    onClose={close}
                />
            </Modal>
            <Modal show={open === 'cancel'} onClose={close} maxWidth="md">
                <ConfirmDialog
                    icon="ban"
                    tone="slate"
                    title="Cancel this trip request?"
                    text="This can't be undone. You can file a new request anytime."
                    confirmLabel="Yes, cancel it"
                    confirmVariant="danger"
                    url={route('bookings.cancel', booking.id)}
                    onClose={close}
                />
            </Modal>
        </>
    );
}
