import BookingActions from '@/Components/BookingActions';
import Icon from '@/Components/Icon';
import StatusBadge, { formatDate, formatDateTime, formatDuration, formatTime } from '@/Components/StatusBadge';
import { Avatar, Card, CardHeader, PageHeader } from '@/Components/UI';
import AuthenticatedLayout from '@/Layouts/AuthenticatedLayout';
import { Head, usePage } from '@inertiajs/react';

function Detail({ icon, label, children }) {
    return (
        <div className="flex gap-3">
            <span className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-slate-100 text-slate-500">
                <Icon name={icon} className="h-5 w-5" />
            </span>
            <div className="min-w-0">
                <dt className="text-xs font-medium uppercase tracking-wide text-gray-500">{label}</dt>
                <dd className="mt-0.5 whitespace-pre-line text-sm text-gray-900">
                    {children || <span className="text-gray-400">—</span>}
                </dd>
            </div>
        </div>
    );
}

function Timeline({ booking }) {
    const reviewed = ['approved', 'rejected', 'completed'].includes(booking.status);
    const steps = [
        { icon: 'document', title: 'Request filed', time: booking.created_at, state: 'done' },
        booking.status === 'cancelled'
            ? { icon: 'ban', title: 'Cancelled by requester', time: booking.updated_at, state: 'muted' }
            : booking.status === 'rejected'
              ? { icon: 'xCircle', title: `Rejected by ${booking.approver?.name ?? 'Motorpool'}`, time: booking.approved_at, state: 'bad' }
              : {
                    icon: 'check',
                    title: reviewed ? `Approved by ${booking.approver?.name ?? 'Motorpool'}` : 'Waiting for Motorpool approval',
                    time: reviewed ? booking.approved_at : null,
                    state: reviewed ? 'done' : 'current',
                },
    ];
    if (!['cancelled', 'rejected'].includes(booking.status)) {
        steps.push({
            icon: 'checkBadge',
            title: booking.status === 'completed' ? 'Trip completed' : 'Trip completion',
            time: booking.status === 'completed' ? booking.updated_at : null,
            state: booking.status === 'completed' ? 'done' : booking.status === 'approved' ? 'current' : 'todo',
        });
    }

    const tone = {
        done: 'bg-emerald-600 text-white',
        current: 'bg-amber-100 text-amber-700 ring-4 ring-amber-50',
        bad: 'bg-red-600 text-white',
        muted: 'bg-slate-400 text-white',
        todo: 'bg-slate-100 text-slate-400',
    };

    return (
        <ol className="relative space-y-6 p-5">
            {steps.map((s, i) => (
                <li key={i} className="relative flex gap-3">
                    {i < steps.length - 1 && <span className="absolute left-4 top-9 h-[calc(100%-0.5rem)] w-px bg-gray-200" />}
                    <span className={'relative inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-full ' + tone[s.state]}>
                        <Icon name={s.icon} className="h-4 w-4" strokeWidth={2} />
                    </span>
                    <div className="pt-1">
                        <div className={'text-sm font-medium ' + (s.state === 'todo' ? 'text-gray-400' : 'text-gray-900')}>
                            {s.title}
                        </div>
                        {s.time && <div className="text-xs text-gray-500">{formatDateTime(s.time)}</div>}
                    </div>
                </li>
            ))}
        </ol>
    );
}

export default function Show({ booking, vehicles, can }) {
    const { auth } = usePage().props;
    const hasActions =
        (can.manage && ['pending', 'approved'].includes(booking.status)) || (can.cancel && booking.status === 'pending');

    return (
        <AuthenticatedLayout>
            <Head title={`Trip Request #${booking.id}`} />

            <div className="py-8">
                <div className="mx-auto max-w-6xl space-y-6 px-4 sm:px-6 lg:px-8">
                    <PageHeader
                        back={route('bookings.index')}
                        title={booking.destination}
                        subtitle={`${booking.reference} · filed ${formatDateTime(booking.created_at)}`}
                        actions={<StatusBadge status={booking.status} size="lg" />}
                    />

                    {/* Action bar */}
                    {hasActions && (
                        <div
                            className={
                                'flex flex-col gap-4 rounded-2xl border p-5 sm:flex-row sm:items-center sm:justify-between ' +
                                (booking.status === 'pending' ? 'border-amber-200 bg-amber-50' : 'border-blue-200 bg-blue-50')
                            }
                        >
                            <div className="flex items-center gap-3">
                                <span
                                    className={
                                        'inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-full ' +
                                        (booking.status === 'pending' ? 'bg-amber-100 text-amber-700' : 'bg-blue-100 text-blue-700')
                                    }
                                >
                                    <Icon name={booking.status === 'pending' ? 'clock' : 'truck'} className="h-5 w-5" />
                                </span>
                                <div>
                                    <div className="font-semibold text-gray-900">
                                        {booking.status === 'pending'
                                            ? can.manage
                                                ? 'This request needs your decision'
                                                : 'Waiting for Motorpool approval'
                                            : 'Trip is approved and scheduled'}
                                    </div>
                                    <div className="text-sm text-gray-600">
                                        {booking.status === 'pending'
                                            ? can.manage
                                                ? 'Approve it with a vehicle, or reject it with a reason.'
                                                : 'You can still cancel while it is pending.'
                                            : 'Mark it completed once the vehicle is back.'}
                                    </div>
                                </div>
                            </div>
                            <BookingActions
                                booking={booking}
                                vehicles={vehicles}
                                isAdmin={can.manage}
                                canCancel={can.cancel}
                            />
                        </div>
                    )}

                    {booking.admin_remarks && (
                        <div
                            className={
                                'flex gap-3 rounded-2xl border p-4 text-sm ' +
                                (booking.status === 'rejected'
                                    ? 'border-red-200 bg-red-50 text-red-800'
                                    : 'border-emerald-200 bg-emerald-50 text-emerald-800')
                            }
                        >
                            <Icon name="chat" className="mt-0.5 h-5 w-5 shrink-0" />
                            <div>
                                <div className="font-semibold">Motorpool remarks</div>
                                <div className="mt-0.5 whitespace-pre-line">{booking.admin_remarks}</div>
                            </div>
                        </div>
                    )}

                    <div className="grid gap-6 lg:grid-cols-3">
                        <div className="space-y-6 lg:col-span-2">
                            <Card>
                                <CardHeader icon="document" title="Trip details" />
                                <dl className="grid gap-5 p-5 sm:grid-cols-2">
                                    <Detail icon="document" label="Purpose">
                                        {booking.purpose}
                                    </Detail>
                                    <Detail icon="pin" label="Destination">
                                        {booking.destination}
                                    </Detail>
                                    <Detail icon="calendar" label="Departure">
                                        {formatDate(booking.departure_at)}
                                        <span className="block text-gray-500">{formatTime(booking.departure_at)}</span>
                                    </Detail>
                                    <Detail icon="clock" label="Expected return">
                                        {formatDate(booking.return_at)}
                                        <span className="block text-gray-500">
                                            {formatTime(booking.return_at)} · {formatDuration(booking.departure_at, booking.return_at)}
                                        </span>
                                    </Detail>
                                    <Detail icon="users" label="Passengers">
                                        {booking.passenger_count} {booking.passenger_count > 1 ? 'persons' : 'person'}
                                        {booking.passengers && (
                                            <span className="mt-1 block text-gray-600">{booking.passengers}</span>
                                        )}
                                    </Detail>
                                    <Detail icon="truck" label="Assigned vehicle">
                                        {booking.vehicle ? (
                                            <>
                                                {booking.vehicle.name}
                                                <span className="block text-gray-500">
                                                    {booking.vehicle.plate_number} · {booking.vehicle.capacity} seats
                                                </span>
                                            </>
                                        ) : (
                                            <span className="italic text-gray-400">Not yet assigned</span>
                                        )}
                                    </Detail>
                                </dl>
                            </Card>
                        </div>

                        <div className="space-y-6">
                            <Card>
                                <CardHeader icon="user" title="Requested by" />
                                <div className="flex items-center gap-3 p-5">
                                    <Avatar name={booking.requester_name} className="h-11 w-11 text-sm" />
                                    <div className="min-w-0">
                                        <div className="truncate font-semibold text-gray-900">{booking.requester_name}</div>
                                        {booking.requester_position && (
                                            <div className="truncate text-sm text-gray-600">{booking.requester_position}</div>
                                        )}
                                        {booking.requester_office && (
                                            <div className="flex items-center gap-1 truncate text-xs text-gray-500">
                                                <Icon name="building" className="h-3.5 w-3.5" />
                                                {booking.requester_office}
                                            </div>
                                        )}
                                    </div>
                                </div>
                                {booking.requester_contact && (
                                    <a
                                        href={`tel:${booking.requester_contact.replace(/\s/g, '')}`}
                                        className="flex items-center gap-2 border-t border-gray-100 px-5 py-3 text-sm font-medium text-blue-600 hover:bg-blue-50/50"
                                    >
                                        <Icon name="chat" className="h-4 w-4" />
                                        {booking.requester_contact}
                                    </a>
                                )}
                            </Card>

                            <Card>
                                <CardHeader icon="clock" title="Progress" />
                                <Timeline booking={booking} />
                            </Card>
                        </div>
                    </div>
                </div>
            </div>
        </AuthenticatedLayout>
    );
}
