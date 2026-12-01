import Icon from '@/Components/Icon';
import StatusBadge, { formatDateTime } from '@/Components/StatusBadge';
import TripCalendar from '@/Components/TripCalendar';
import AuthenticatedLayout from '@/Layouts/AuthenticatedLayout';
import { Head, Link, usePage } from '@inertiajs/react';

const tones = {
    amber: 'bg-amber-50 text-amber-600 ring-amber-100',
    blue: 'bg-blue-50 text-blue-600 ring-blue-100',
    green: 'bg-emerald-50 text-emerald-600 ring-emerald-100',
    violet: 'bg-violet-50 text-violet-600 ring-violet-100',
    slate: 'bg-slate-100 text-slate-600 ring-slate-200',
};

function StatCard({ icon, tone, label, value, hint, href }) {
    const body = (
        <div className="group flex h-full items-start gap-4 rounded-2xl border border-gray-200 bg-white p-5 shadow-sm transition hover:border-blue-200 hover:shadow-md">
            <span className={'inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-xl ring-1 ' + tones[tone]}>
                <Icon name={icon} className="h-6 w-6" />
            </span>
            <div className="min-w-0 flex-1">
                <div className="text-sm font-medium text-gray-500">{label}</div>
                <div className="mt-1 text-2xl font-bold text-gray-900">{value}</div>
                {hint && <div className="mt-0.5 text-xs text-gray-400">{hint}</div>}
            </div>
            {href && (
                <Icon
                    name="chevronRight"
                    className="mt-1 h-4 w-4 text-gray-300 transition group-hover:translate-x-0.5 group-hover:text-blue-500"
                />
            )}
        </div>
    );
    return href ? (
        <Link href={href} className="block h-full">
            {body}
        </Link>
    ) : (
        body
    );
}

function DateBlock({ value }) {
    const d = new Date((value || '').replace(' ', 'T'));
    if (isNaN(d)) return null;
    return (
        <div className="flex h-14 w-14 shrink-0 flex-col items-center justify-center rounded-xl border border-blue-100 bg-blue-50 text-blue-700">
            <span className="text-[10px] font-semibold uppercase tracking-wide">
                {d.toLocaleString('en-PH', { month: 'short' })}
            </span>
            <span className="text-xl font-bold leading-none">{d.getDate()}</span>
        </div>
    );
}

function timeOnly(value) {
    const d = new Date((value || '').replace(' ', 'T'));
    return isNaN(d) ? '' : d.toLocaleTimeString('en-PH', { hour: 'numeric', minute: '2-digit' });
}

function greeting() {
    const h = new Date().getHours();
    return h < 12 ? 'Good morning' : h < 18 ? 'Good afternoon' : 'Good evening';
}

function SectionCard({ title, icon, action, children }) {
    return (
        <div className="overflow-hidden rounded-2xl border border-gray-200 bg-white shadow-sm">
            <div className="flex items-center justify-between border-b border-gray-100 px-5 py-4">
                <h3 className="flex items-center gap-2 font-semibold text-gray-900">
                    <Icon name={icon} className="h-5 w-5 text-gray-400" />
                    {title}
                </h3>
                {action}
            </div>
            {children}
        </div>
    );
}

function UpcomingTrips({ trips, isAdmin }) {
    if (trips.length === 0) {
        return (
            <div className="flex flex-col items-center px-6 py-12 text-center">
                <span className="inline-flex h-14 w-14 items-center justify-center rounded-full bg-slate-100 text-slate-400">
                    <Icon name="calendar" className="h-7 w-7" />
                </span>
                <p className="mt-4 font-medium text-gray-900">No upcoming trips</p>
                <p className="mt-1 text-sm text-gray-500">New and approved trip requests will show up here.</p>
                <Link
                    href={route('request.create')}
                    className="mt-5 inline-flex items-center gap-2 rounded-lg bg-blue-600 px-4 py-2 text-sm font-semibold text-white hover:bg-blue-700"
                >
                    <Icon name="plus" className="h-4 w-4" />
                    Request a Trip
                </Link>
            </div>
        );
    }

    return (
        <ul className="divide-y divide-gray-100">
            {trips.map((b) => (
                <li key={b.id}>
                    <Link
                        href={route('bookings.show', b.id)}
                        className="group flex items-center gap-4 px-5 py-4 transition hover:bg-slate-50"
                    >
                        <DateBlock value={b.departure_at} />
                        <div className="min-w-0 flex-1">
                            <div className="flex items-center gap-2">
                                <span className="truncate font-semibold text-gray-900">{b.destination}</span>
                                <StatusBadge status={b.status} />
                            </div>
                            <div className="mt-0.5 truncate text-sm text-gray-500">{b.purpose}</div>
                            <div className="mt-1.5 flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-gray-500">
                                <span className="inline-flex items-center gap-1">
                                    <Icon name="clock" className="h-3.5 w-3.5" />
                                    {timeOnly(b.departure_at)} – {timeOnly(b.return_at)}
                                </span>
                                <span className="inline-flex items-center gap-1">
                                    <Icon name="truck" className="h-3.5 w-3.5" />
                                    {b.vehicle ? `${b.vehicle.name} (${b.vehicle.plate_number})` : 'No vehicle yet'}
                                </span>
                                {isAdmin && (
                                    <span className="inline-flex items-center gap-1">
                                        <Icon name="users" className="h-3.5 w-3.5" />
                                        {b.requester_name}
                                    </span>
                                )}
                            </div>
                        </div>
                        <Icon
                            name="chevronRight"
                            className="h-5 w-5 shrink-0 text-gray-300 transition group-hover:text-blue-500"
                        />
                    </Link>
                </li>
            ))}
        </ul>
    );
}

function FleetStatus({ fleet }) {
    const state = (v) => {
        if (v.status !== 'available')
            return { label: v.status === 'maintenance' ? 'Maintenance' : 'Inactive', dot: 'bg-gray-400', icon: 'wrench' };
        if (v.on_trip) return { label: 'On a trip', dot: 'bg-amber-500', icon: 'signal' };
        return { label: 'Available', dot: 'bg-emerald-500', icon: 'check' };
    };

    return (
        <ul className="divide-y divide-gray-100">
            {fleet.length === 0 && <li className="px-5 py-6 text-sm text-gray-500">No vehicles yet.</li>}
            {fleet.map((v) => {
                const s = state(v);
                return (
                    <li key={v.id} className="flex items-center gap-3 px-5 py-3.5">
                        <span className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-slate-100 text-slate-600">
                            <Icon name="truck" className="h-5 w-5" />
                        </span>
                        <div className="min-w-0 flex-1">
                            <div className="truncate text-sm font-semibold text-gray-900">{v.name}</div>
                            <div className="text-xs text-gray-500">
                                {v.plate_number} · {v.capacity} seats
                                {v.next_trip && ` · next ${formatDateTime(v.next_trip)}`}
                            </div>
                        </div>
                        <span className="inline-flex items-center gap-1.5 text-xs font-medium text-gray-600">
                            <span className={'h-2 w-2 rounded-full ' + s.dot} />
                            {s.label}
                        </span>
                    </li>
                );
            })}
        </ul>
    );
}

function HowItWorks() {
    const steps = [
        ['clipboard', 'File a request', 'Purpose, destination, schedule and passengers.'],
        ['truck', 'Vehicle assignment', 'Motorpool checks availability and assigns a vehicle.'],
        ['check', 'Approval', 'You will see the status change here on your dashboard.'],
    ];
    return (
        <ol className="space-y-4 p-5">
            {steps.map(([icon, title, text], i) => (
                <li key={title} className="flex gap-3">
                    <span className="relative inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-blue-50 text-blue-600">
                        <Icon name={icon} className="h-5 w-5" />
                        <span className="absolute -right-1 -top-1 inline-flex h-4 w-4 items-center justify-center rounded-full bg-blue-600 text-[10px] font-bold text-white">
                            {i + 1}
                        </span>
                    </span>
                    <div>
                        <div className="text-sm font-semibold text-gray-900">{title}</div>
                        <div className="text-sm text-gray-500">{text}</div>
                    </div>
                </li>
            ))}
        </ol>
    );
}

export default function Dashboard({ stats, upcoming, fleet }) {
    const { user, is_admin: isAdmin } = usePage().props.auth;
    const firstName = user.name.split(' ')[0];
    const today = new Date().toLocaleDateString('en-PH', {
        weekday: 'long',
        month: 'long',
        day: 'numeric',
        year: 'numeric',
    });

    return (
        <AuthenticatedLayout>
            <Head title="Dashboard" />

            <div className="py-8">
                <div className="mx-auto max-w-7xl space-y-6 px-4 sm:px-6 lg:px-8">
                    {/* Welcome banner */}
                    <div className="relative overflow-hidden rounded-2xl bg-gradient-to-r from-blue-700 via-blue-600 to-sky-500 p-6 text-white shadow-sm sm:p-8">
                        <div className="absolute -right-10 -top-16 h-56 w-56 rounded-full bg-white/10" />
                        <div className="absolute -bottom-20 right-32 h-40 w-40 rounded-full bg-white/10" />
                        <Icon
                            name="truck"
                            className="absolute -bottom-6 right-6 hidden h-40 w-40 text-white/15 md:block"
                            strokeWidth={1}
                        />
                        <div className="relative flex flex-col gap-5 sm:flex-row sm:items-end sm:justify-between">
                            <div>
                                <p className="flex items-center gap-2 text-sm text-blue-100">
                                    <Icon name="calendar" className="h-4 w-4" />
                                    {today}
                                </p>
                                <h1 className="mt-2 text-2xl font-bold sm:text-3xl">
                                    {greeting()}, {firstName}!
                                </h1>
                                <p className="mt-1 max-w-xl text-blue-100">
                                    {isAdmin
                                        ? stats.pending > 0
                                            ? `You have ${stats.pending} trip request${stats.pending === 1 ? '' : 's'} waiting for review.`
                                            : 'All trip requests are reviewed. Nice work!'
                                        : 'Need a service vehicle? File a trip request and track it here.'}
                                </p>
                            </div>
                            <div className="flex flex-wrap gap-2 md:me-44">
                                <Link
                                    href={route('request.create')}
                                    className="inline-flex items-center gap-2 rounded-lg bg-white px-4 py-2.5 text-sm font-semibold text-blue-700 shadow-sm hover:bg-blue-50"
                                >
                                    <Icon name="plus" className="h-4 w-4" strokeWidth={2} />
                                    Request a Trip
                                </Link>
                                {isAdmin && stats.pending > 0 && (
                                    <Link
                                        href={route('bookings.index', { status: 'pending' })}
                                        className="inline-flex items-center gap-2 rounded-lg bg-white/15 px-4 py-2.5 text-sm font-semibold text-white ring-1 ring-white/30 hover:bg-white/25"
                                    >
                                        Review Requests
                                        <Icon name="arrowRight" className="h-4 w-4" />
                                    </Link>
                                )}
                            </div>
                        </div>
                    </div>

                    {/* Stats */}
                    <div className={'grid grid-cols-1 gap-4 sm:grid-cols-2 ' + (isAdmin ? 'lg:grid-cols-4' : 'lg:grid-cols-3')}>
                        <StatCard
                            icon="clock"
                            tone="amber"
                            label="Pending requests"
                            value={stats.pending}
                            hint="Awaiting Motorpool review"
                            href={route('bookings.index', { status: 'pending' })}
                        />
                        <StatCard
                            icon="calendar"
                            tone="blue"
                            label="Upcoming trips"
                            value={stats.upcoming}
                            hint="Approved, not yet departed"
                            href={route('bookings.index', { status: 'approved' })}
                        />
                        {isAdmin ? (
                            <StatCard
                                icon="signal"
                                tone="violet"
                                label="Trips today"
                                value={stats.today}
                                hint="Approved trips on the road today"
                            />
                        ) : null}
                        {isAdmin ? (
                            <StatCard
                                icon="truck"
                                tone="green"
                                label="Vehicles available"
                                value={
                                    <>
                                        {stats.vehicles_available}
                                        <span className="text-base font-medium text-gray-400"> / {stats.vehicles_total}</span>
                                    </>
                                }
                                hint="In service and bookable"
                                href={route('vehicles.index')}
                            />
                        ) : (
                            <StatCard
                                icon="check"
                                tone="green"
                                label="Completed trips"
                                value={stats.completed}
                                hint="Trips you have taken"
                                href={route('bookings.index', { status: 'completed' })}
                            />
                        )}
                    </div>

                    {isAdmin && (
                        <div className="overflow-hidden rounded-2xl border border-gray-200 bg-white shadow-sm">
                            <TripCalendar />
                        </div>
                    )}

                    {/* Main content */}
                    <div className="grid gap-6 lg:grid-cols-3">
                        <div className="lg:col-span-2">
                            <SectionCard
                                title="Upcoming trips"
                                icon="calendar"
                                action={
                                    <Link
                                        href={route('bookings.index')}
                                        className="inline-flex items-center gap-1 text-sm font-medium text-blue-600 hover:text-blue-800"
                                    >
                                        View all
                                        <Icon name="arrowRight" className="h-4 w-4" />
                                    </Link>
                                }
                            >
                                <UpcomingTrips trips={upcoming} isAdmin={isAdmin} />
                            </SectionCard>
                        </div>

                        <div>
                            {isAdmin ? (
                                <SectionCard
                                    title="Fleet status"
                                    icon="truck"
                                    action={
                                        <Link
                                            href={route('vehicles.index')}
                                            className="inline-flex items-center gap-1 text-sm font-medium text-blue-600 hover:text-blue-800"
                                        >
                                            Manage
                                            <Icon name="arrowRight" className="h-4 w-4" />
                                        </Link>
                                    }
                                >
                                    <FleetStatus fleet={fleet} />
                                </SectionCard>
                            ) : (
                                <SectionCard title="How it works" icon="sparkles">
                                    <HowItWorks />
                                </SectionCard>
                            )}
                        </div>
                    </div>
                </div>
            </div>
        </AuthenticatedLayout>
    );
}
