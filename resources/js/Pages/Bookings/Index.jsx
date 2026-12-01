import BookingActions from '@/Components/BookingActions';
import Icon from '@/Components/Icon';
import StatusBadge, { formatDate, formatTime } from '@/Components/StatusBadge';
import { Avatar, Button, Card, EmptyState, Input, PageHeader } from '@/Components/UI';
import AuthenticatedLayout from '@/Layouts/AuthenticatedLayout';
import { Head, Link, router, usePage } from '@inertiajs/react';
import { useEffect, useRef, useState } from 'react';

const labels = {
    pending: 'Pending',
    approved: 'Approved',
    completed: 'Completed',
    rejected: 'Rejected',
    cancelled: 'Cancelled',
};
const tabOrder = ['pending', 'approved', 'completed', 'rejected', 'cancelled'];

function visit(params) {
    const clean = Object.fromEntries(Object.entries(params).filter(([, v]) => v));
    router.get(route('bookings.index'), clean, { preserveState: true, preserveScroll: true, replace: true });
}

function Tabs({ filters, counts }) {
    const total = Object.values(counts).reduce((a, b) => a + Number(b), 0);
    const tabs = [[null, 'All', total], ...tabOrder.map((s) => [s, labels[s], Number(counts[s] ?? 0)])];
    const current = filters.status ?? null;

    return (
        <div>
            <div className="inline-flex flex-wrap gap-1 rounded-xl bg-slate-100 p-1">
                {tabs.map(([s, label, n]) => {
                    const active = current === s;
                    return (
                        <button
                            key={label}
                            onClick={() => visit({ status: s, q: filters.q })}
                            className={
                                'inline-flex items-center gap-2 whitespace-nowrap rounded-lg px-3 py-1.5 text-sm font-medium transition ' +
                                (active ? 'bg-white text-gray-900 shadow-sm' : 'text-gray-600 hover:text-gray-900')
                            }
                        >
                            {label}
                            <span
                                className={
                                    'rounded-full px-1.5 text-xs font-semibold ' +
                                    (active
                                        ? s === 'pending' && n > 0
                                            ? 'bg-amber-100 text-amber-700'
                                            : 'bg-blue-100 text-blue-700'
                                        : 'bg-white/70 text-gray-500')
                                }
                            >
                                {n}
                            </span>
                        </button>
                    );
                })}
            </div>
        </div>
    );
}

function SearchBox({ filters }) {
    const [q, setQ] = useState(filters.q ?? '');
    const first = useRef(true);
    useEffect(() => {
        if (first.current) {
            first.current = false;
            return;
        }
        const t = setTimeout(() => visit({ status: filters.status, q }), 350);
        return () => clearTimeout(t);
    }, [q]);

    return (
        <div className="w-full sm:w-72">
            <Input
                icon="search"
                type="search"
                value={q}
                onChange={(e) => setQ(e.target.value)}
                placeholder="Search destination, purpose, name…"
                aria-label="Search trip requests"
            />
        </div>
    );
}

function Pagination({ links }) {
    return (
        <div className="flex flex-wrap items-center justify-center gap-1">
            {links.map((link, i) => (
                <Link
                    key={i}
                    href={link.url ?? ''}
                    preserveScroll
                    preserveState
                    className={
                        'min-w-9 rounded-lg px-3 py-1.5 text-center text-sm font-medium transition ' +
                        (link.active
                            ? 'bg-blue-600 text-white shadow-sm'
                            : link.url
                              ? 'bg-white text-gray-700 ring-1 ring-gray-200 hover:bg-gray-50'
                              : 'pointer-events-none text-gray-300')
                    }
                    dangerouslySetInnerHTML={{ __html: link.label }}
                />
            ))}
        </div>
    );
}

function VehicleCell({ vehicle }) {
    return vehicle ? (
        <span className="flex min-w-0 items-center gap-2 text-gray-700" title={`${vehicle.name} (${vehicle.plate_number})`}>
            <Icon name="truck" className="h-4 w-4 shrink-0 text-gray-400" />
            <span className="min-w-0">
                <span className="block truncate">{vehicle.name}</span>
                <span className="block truncate text-xs text-gray-500">{vehicle.plate_number}</span>
            </span>
        </span>
    ) : (
        <span className="text-xs italic text-gray-400">Not assigned</span>
    );
}

export default function Index({ bookings, filters, counts, vehicles }) {
    const { auth } = usePage().props;
    const isAdmin = auth.is_admin;
    const title = isAdmin ? 'Trip Requests' : 'My Trips';
    const pending = Number(counts.pending ?? 0);

    return (
        <AuthenticatedLayout>
            <Head title={title} />

            <div className="py-8">
                <div className="mx-auto max-w-7xl space-y-6 px-4 sm:px-6 lg:px-8">
                    <PageHeader
                        icon="clipboard"
                        title={title}
                        subtitle={
                            isAdmin
                                ? pending > 0
                                    ? `${pending} request${pending > 1 ? 's' : ''} waiting for your approval`
                                    : 'Review, approve and track official trips'
                                : 'Your filed trip requests and their status'
                        }
                        actions={
                            <Button href={route('request.create')} icon="plus">
                                Request a Trip
                            </Button>
                        }
                    />

                    <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
                        <Tabs filters={filters} counts={counts} />
                        <SearchBox filters={filters} />
                    </div>

                    <Card className="overflow-hidden">
                        {bookings.data.length === 0 ? (
                            <EmptyState
                                icon={filters.q ? 'search' : 'clipboard'}
                                title={filters.q ? 'No matching trip requests' : 'No trip requests here yet'}
                                text={
                                    filters.q
                                        ? 'Try a different search or clear the filter.'
                                        : 'Trip requests will appear here once they are filed.'
                                }
                                action={
                                    filters.q || filters.status ? (
                                        <Button variant="secondary" onClick={() => visit({})}>
                                            Clear filters
                                        </Button>
                                    ) : (
                                        <Button href={route('request.create')} icon="plus">
                                            Request a Trip
                                        </Button>
                                    )
                                }
                            />
                        ) : (
                            <>
                                {/* Desktop table */}
                                {/* table-fixed + set column widths: long text truncates instead of widening the table */}
                                <div className="hidden xl:block">
                                <table className="w-full table-fixed divide-y divide-gray-100 text-sm">
                                    <colgroup>
                                        <col />
                                        <col className="w-44" />
                                        {isAdmin && <col className="w-[22%]" />}
                                        <col className="w-40" />
                                        <col className="w-32" />
                                        <col className="w-56" />
                                    </colgroup>
                                    <thead className="bg-slate-50 text-left text-xs font-semibold uppercase tracking-wide text-gray-500">
                                        <tr>
                                            <th className="px-4 py-3">Trip</th>
                                            <th className="px-4 py-3">Schedule</th>
                                            {isAdmin && <th className="px-4 py-3">Requested by</th>}
                                            <th className="px-4 py-3">Vehicle</th>
                                            <th className="px-4 py-3">Status</th>
                                            <th className="px-4 py-3 text-right">Actions</th>
                                        </tr>
                                    </thead>
                                    <tbody className="divide-y divide-gray-100">
                                        {bookings.data.map((b) => (
                                            <tr
                                                key={b.id}
                                                className={
                                                    'align-middle transition hover:bg-slate-50/70 ' +
                                                    (isAdmin && b.status === 'pending' ? 'bg-amber-50/30' : '')
                                                }
                                            >
                                                <td className="px-4 py-4">
                                                    <Link
                                                        href={route('bookings.show', b.id)}
                                                        className="block truncate font-semibold text-gray-900 hover:text-blue-600"
                                                        title={b.destination}
                                                    >
                                                        {b.destination}
                                                    </Link>
                                                    <div className="truncate text-gray-500" title={b.purpose}>
                                                        {b.purpose}
                                                    </div>
                                                </td>
                                                <td className="whitespace-nowrap px-4 py-4">
                                                    <div className="font-medium text-gray-900">{formatDate(b.departure_at)}</div>
                                                    <div className="text-gray-500">
                                                        {formatTime(b.departure_at)} – {formatTime(b.return_at)}
                                                    </div>
                                                </td>
                                                {isAdmin && (
                                                    <td className="px-4 py-4">
                                                        <div className="flex min-w-0 items-center gap-2.5">
                                                            <Avatar name={b.requester_name} className="h-8 w-8 text-[11px]" />
                                                            <div className="min-w-0">
                                                                <div className="truncate font-medium text-gray-900" title={b.requester_name}>
                                                                    {b.requester_name}
                                                                </div>
                                                                <div className="truncate text-xs text-gray-500" title={b.requester_office}>
                                                                    {b.requester_office}
                                                                </div>
                                                            </div>
                                                        </div>
                                                    </td>
                                                )}
                                                <td className="px-4 py-4">
                                                    <VehicleCell vehicle={b.vehicle} />
                                                </td>
                                                <td className="px-4 py-4">
                                                    <StatusBadge status={b.status} />
                                                </td>
                                                <td className="px-4 py-4">
                                                    <div className="flex items-center justify-end gap-1.5 [&>div]:flex-nowrap">
                                                        <BookingActions
                                                            booking={b}
                                                            vehicles={vehicles}
                                                            isAdmin={isAdmin}
                                                            canCancel={!isAdmin && b.user_id == auth.user.id}
                                                            size="sm"
                                                        />
                                                        <Link
                                                            href={route('bookings.show', b.id)}
                                                            className="inline-flex h-8 w-8 items-center justify-center rounded-lg text-gray-400 transition hover:bg-gray-100 hover:text-gray-700"
                                                            title="View details"
                                                        >
                                                            <Icon name="eye" className="h-4 w-4" />
                                                        </Link>
                                                    </div>
                                                </td>
                                            </tr>
                                        ))}
                                    </tbody>
                                </table>
                                </div>

                                {/* Mobile cards */}
                                <ul className="divide-y divide-gray-100 xl:hidden">
                                    {bookings.data.map((b) => (
                                        <li key={b.id} className="space-y-3 p-4">
                                            <Link href={route('bookings.show', b.id)} className="block">
                                                <div className="flex items-start justify-between gap-3">
                                                    <div className="min-w-0">
                                                        <div className="truncate font-semibold text-gray-900">{b.destination}</div>
                                                        <div className="truncate text-sm text-gray-500">{b.purpose}</div>
                                                    </div>
                                                    <StatusBadge status={b.status} />
                                                </div>
                                                <div className="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-xs text-gray-500">
                                                    <span className="inline-flex items-center gap-1">
                                                        <Icon name="calendar" className="h-3.5 w-3.5" />
                                                        {formatDate(b.departure_at)}, {formatTime(b.departure_at)}
                                                    </span>
                                                    {isAdmin && (
                                                        <span className="inline-flex items-center gap-1">
                                                            <Icon name="user" className="h-3.5 w-3.5" />
                                                            {b.requester_name}
                                                        </span>
                                                    )}
                                                    <span className="inline-flex items-center gap-1">
                                                        <Icon name="truck" className="h-3.5 w-3.5" />
                                                        {b.vehicle ? b.vehicle.name : 'Not assigned'}
                                                    </span>
                                                </div>
                                            </Link>
                                            <BookingActions
                                                booking={b}
                                                vehicles={vehicles}
                                                isAdmin={isAdmin}
                                                canCancel={!isAdmin && b.user_id == auth.user.id}
                                                size="sm"
                                                stretch
                                            />
                                        </li>
                                    ))}
                                </ul>
                            </>
                        )}
                    </Card>

                    {bookings.last_page > 1 && (
                        <div className="flex flex-col items-center justify-between gap-3 sm:flex-row">
                            <p className="text-sm text-gray-500">
                                Showing {bookings.from}–{bookings.to} of {bookings.total}
                            </p>
                            <Pagination links={bookings.links} />
                        </div>
                    )}
                </div>
            </div>
        </AuthenticatedLayout>
    );
}
