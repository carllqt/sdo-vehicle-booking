import StatusBadge, { formatDateTime } from '@/Components/StatusBadge';
import AuthenticatedLayout from '@/Layouts/AuthenticatedLayout';
import { Head, Link, router, usePage } from '@inertiajs/react';

export default function Index({ bookings, filters, statuses }) {
    const isAdmin = usePage().props.auth.is_admin;

    const setStatus = (status) =>
        router.get(
            route('bookings.index'),
            status ? { status } : {},
            { preserveState: true, replace: true },
        );

    return (
        <AuthenticatedLayout
            header={
                <div className="flex items-center justify-between">
                    <h2 className="text-xl font-semibold leading-tight text-gray-800">
                        {isAdmin ? 'Trip Requests' : 'My Trips'}
                    </h2>
                    <Link
                        href={route('bookings.create')}
                        className="inline-flex items-center rounded-md border border-transparent bg-gray-800 px-4 py-2 text-xs font-semibold uppercase tracking-widest text-white transition hover:bg-gray-700"
                    >
                        Request a Trip
                    </Link>
                </div>
            }
        >
            <Head title={isAdmin ? 'Trip Requests' : 'My Trips'} />

            <div className="py-12">
                <div className="mx-auto max-w-7xl space-y-4 sm:px-6 lg:px-8">
                    <div className="flex flex-wrap gap-2 px-4 sm:px-0">
                        {[null, ...statuses].map((s) => (
                            <button
                                key={s ?? 'all'}
                                onClick={() => setStatus(s)}
                                className={
                                    'rounded-full px-3 py-1 text-sm capitalize ' +
                                    ((filters.status ?? null) === s
                                        ? 'bg-gray-800 text-white'
                                        : 'bg-white text-gray-600 shadow-sm hover:bg-gray-50')
                                }
                            >
                                {s ?? 'All'}
                            </button>
                        ))}
                    </div>

                    <div className="overflow-x-auto bg-white shadow-sm sm:rounded-lg">
                        <table className="min-w-full divide-y divide-gray-200 text-sm">
                            <thead className="bg-gray-50 text-left text-xs font-medium uppercase tracking-wider text-gray-500">
                                <tr>
                                    <th className="px-6 py-3">Departure</th>
                                    <th className="px-6 py-3">Destination</th>
                                    {isAdmin && <th className="px-6 py-3">Requested by</th>}
                                    <th className="px-6 py-3">Vehicle</th>
                                    <th className="px-6 py-3">Status</th>
                                </tr>
                            </thead>
                            <tbody className="divide-y divide-gray-100">
                                {bookings.data.length === 0 && (
                                    <tr>
                                        <td colSpan={5} className="px-6 py-6 text-center text-gray-500">
                                            No trip requests found.
                                        </td>
                                    </tr>
                                )}
                                {bookings.data.map((b) => (
                                    <tr
                                        key={b.id}
                                        onClick={() => router.visit(route('bookings.show', b.id))}
                                        className="cursor-pointer hover:bg-gray-50"
                                    >
                                        <td className="whitespace-nowrap px-6 py-4">
                                            {formatDateTime(b.departure_at)}
                                        </td>
                                        <td className="px-6 py-4">
                                            <div className="font-medium text-gray-900">{b.destination}</div>
                                            <div className="text-gray-500">{b.purpose}</div>
                                        </td>
                                        {isAdmin && (
                                            <td className="px-6 py-4">
                                                <div>{b.user?.name}</div>
                                                <div className="text-gray-500">{b.user?.office}</div>
                                            </td>
                                        )}
                                        <td className="px-6 py-4">
                                            {b.vehicle ? (
                                                `${b.vehicle.name} (${b.vehicle.plate_number})`
                                            ) : (
                                                <span className="text-gray-400">—</span>
                                            )}
                                        </td>
                                        <td className="px-6 py-4">
                                            <StatusBadge status={b.status} />
                                        </td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>

                    {bookings.last_page > 1 && (
                        <div className="flex flex-wrap gap-1 px-4 sm:px-0">
                            {bookings.links.map((link, i) => (
                                <Link
                                    key={i}
                                    href={link.url ?? ''}
                                    preserveScroll
                                    className={
                                        'rounded px-3 py-1 text-sm ' +
                                        (link.active
                                            ? 'bg-gray-800 text-white'
                                            : link.url
                                              ? 'bg-white text-gray-700 shadow-sm hover:bg-gray-50'
                                              : 'pointer-events-none text-gray-400')
                                    }
                                    dangerouslySetInnerHTML={{ __html: link.label }}
                                />
                            ))}
                        </div>
                    )}
                </div>
            </div>
        </AuthenticatedLayout>
    );
}
