import StatusBadge, { formatDateTime } from '@/Components/StatusBadge';
import AuthenticatedLayout from '@/Layouts/AuthenticatedLayout';
import { Head, Link, usePage } from '@inertiajs/react';

function StatCard({ label, value, href }) {
    const body = (
        <div className="overflow-hidden bg-white p-6 shadow-sm sm:rounded-lg">
            <div className="text-sm font-medium text-gray-500">{label}</div>
            <div className="mt-2 text-3xl font-semibold text-gray-900">{value}</div>
        </div>
    );
    return href ? (
        <Link href={href} className="block transition hover:opacity-80">
            {body}
        </Link>
    ) : (
        body
    );
}

export default function Dashboard({ stats, upcoming }) {
    const isAdmin = usePage().props.auth.is_admin;

    return (
        <AuthenticatedLayout
            header={
                <div className="flex items-center justify-between">
                    <h2 className="text-xl font-semibold leading-tight text-gray-800">
                        Dashboard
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
            <Head title="Dashboard" />

            <div className="py-12">
                <div className="mx-auto max-w-7xl space-y-6 sm:px-6 lg:px-8">
                    <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
                        <StatCard
                            label="Pending requests"
                            value={stats.pending}
                            href={route('bookings.index', { status: 'pending' })}
                        />
                        <StatCard
                            label="Upcoming approved trips"
                            value={stats.upcoming}
                            href={route('bookings.index', { status: 'approved' })}
                        />
                        <StatCard
                            label="Completed trips"
                            value={stats.completed}
                            href={route('bookings.index', { status: 'completed' })}
                        />
                        {isAdmin && (
                            <>
                                <StatCard label="Trips today" value={stats.today} />
                                <StatCard
                                    label="Vehicles available"
                                    value={`${stats.vehicles_available} / ${stats.vehicles_total}`}
                                    href={route('vehicles.index')}
                                />
                            </>
                        )}
                    </div>

                    <div className="overflow-hidden bg-white shadow-sm sm:rounded-lg">
                        <div className="border-b border-gray-100 px-6 py-4">
                            <h3 className="font-semibold text-gray-800">
                                Upcoming trips
                            </h3>
                        </div>
                        {upcoming.length === 0 ? (
                            <p className="p-6 text-sm text-gray-500">
                                No upcoming trips.
                            </p>
                        ) : (
                            <ul className="divide-y divide-gray-100">
                                {upcoming.map((b) => (
                                    <li key={b.id}>
                                        <Link
                                            href={route('bookings.show', b.id)}
                                            className="flex flex-col gap-1 px-6 py-4 hover:bg-gray-50 sm:flex-row sm:items-center sm:justify-between"
                                        >
                                            <div>
                                                <div className="font-medium text-gray-900">
                                                    {b.destination}
                                                </div>
                                                <div className="text-sm text-gray-500">
                                                    {formatDateTime(b.departure_at)}
                                                    {isAdmin && ` · ${b.user?.name}`}
                                                    {b.vehicle &&
                                                        ` · ${b.vehicle.name} (${b.vehicle.plate_number})`}
                                                </div>
                                            </div>
                                            <StatusBadge status={b.status} />
                                        </Link>
                                    </li>
                                ))}
                            </ul>
                        )}
                    </div>
                </div>
            </div>
        </AuthenticatedLayout>
    );
}
