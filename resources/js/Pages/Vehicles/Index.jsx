import Icon from '@/Components/Icon';
import Modal from '@/Components/Modal';
import StatusBadge from '@/Components/StatusBadge';
import { Button, Card, EmptyState, Input, PageHeader } from '@/Components/UI';
import AuthenticatedLayout from '@/Layouts/AuthenticatedLayout';
import { Head, router } from '@inertiajs/react';
import { useMemo, useState } from 'react';

const filters = [
    ['all', 'All'],
    ['available', 'Available'],
    ['maintenance', 'Maintenance'],
    ['inactive', 'Inactive'],
];

const accent = {
    available: 'from-emerald-500 to-emerald-600',
    maintenance: 'from-amber-400 to-amber-500',
    inactive: 'from-slate-400 to-slate-500',
};

export default function Index({ vehicles }) {
    const [q, setQ] = useState('');
    const [status, setStatus] = useState('all');
    const [toDelete, setToDelete] = useState(null);
    const [deleting, setDeleting] = useState(false);

    const shown = useMemo(() => {
        const term = q.trim().toLowerCase();
        return vehicles.filter(
            (v) =>
                (status === 'all' || v.status === status) &&
                (!term || [v.name, v.plate_number, v.type].some((s) => s?.toLowerCase().includes(term))),
        );
    }, [vehicles, q, status]);

    const count = (s) => (s === 'all' ? vehicles.length : vehicles.filter((v) => v.status === s).length);

    const destroy = () =>
        router.delete(route('vehicles.destroy', toDelete.id), {
            preserveScroll: true,
            onStart: () => setDeleting(true),
            onFinish: () => {
                setDeleting(false);
                setToDelete(null);
            },
        });

    return (
        <AuthenticatedLayout>
            <Head title="Vehicles" />

            <div className="py-8">
                <div className="mx-auto max-w-7xl space-y-6 px-4 sm:px-6 lg:px-8">
                    <PageHeader
                        icon="truck"
                        title="Vehicles"
                        subtitle={`${count('available')} of ${vehicles.length} vehicles in service`}
                        actions={
                            <Button href={route('vehicles.create')} icon="plus">
                                Add Vehicle
                            </Button>
                        }
                    />

                    <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
                        <div>
                            <div className="inline-flex flex-wrap gap-1 rounded-xl bg-slate-100 p-1">
                                {filters.map(([key, label]) => (
                                    <button
                                        key={key}
                                        onClick={() => setStatus(key)}
                                        className={
                                            'inline-flex items-center gap-2 whitespace-nowrap rounded-lg px-3 py-1.5 text-sm font-medium transition ' +
                                            (status === key ? 'bg-white text-gray-900 shadow-sm' : 'text-gray-600 hover:text-gray-900')
                                        }
                                    >
                                        {label}
                                        <span className="rounded-full bg-white/70 px-1.5 text-xs font-semibold text-gray-500">
                                            {count(key)}
                                        </span>
                                    </button>
                                ))}
                            </div>
                        </div>
                        <div className="w-full sm:w-72">
                            <Input
                                icon="search"
                                type="search"
                                value={q}
                                onChange={(e) => setQ(e.target.value)}
                                placeholder="Search name, plate, type…"
                                aria-label="Search vehicles"
                            />
                        </div>
                    </div>

                    {shown.length === 0 ? (
                        <Card>
                            <EmptyState
                                icon="truck"
                                title={vehicles.length ? 'No vehicles match' : 'No vehicles yet'}
                                text={vehicles.length ? 'Try a different search or filter.' : 'Add the office vehicles that can be booked.'}
                                action={
                                    !vehicles.length && (
                                        <Button href={route('vehicles.create')} icon="plus">
                                            Add Vehicle
                                        </Button>
                                    )
                                }
                            />
                        </Card>
                    ) : (
                        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                            {shown.map((v) => (
                                <Card key={v.id} className="group flex flex-col overflow-hidden transition hover:shadow-md">
                                    <div className={'h-1.5 bg-gradient-to-r ' + (accent[v.status] ?? accent.inactive)} />
                                    <div className="flex flex-1 flex-col p-5">
                                        <div className="flex items-start justify-between gap-3">
                                            <div className="flex min-w-0 items-center gap-3">
                                                <span className="inline-flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-blue-50 text-blue-600">
                                                    <Icon name="truck" className="h-6 w-6" />
                                                </span>
                                                <div className="min-w-0">
                                                    <h3 className="truncate font-semibold text-gray-900">{v.name}</h3>
                                                    <span className="mt-0.5 inline-block rounded-md border border-gray-300 bg-gray-50 px-1.5 py-0.5 font-mono text-xs font-semibold tracking-wider text-gray-700">
                                                        {v.plate_number}
                                                    </span>
                                                </div>
                                            </div>
                                            <StatusBadge status={v.status} />
                                        </div>

                                        <dl className="mt-5 grid grid-cols-3 gap-2 rounded-xl bg-slate-50 p-3 text-center">
                                            <div>
                                                <dt className="text-[11px] font-medium uppercase tracking-wide text-gray-500">Type</dt>
                                                <dd className="mt-0.5 truncate text-sm font-semibold text-gray-900">{v.type || '—'}</dd>
                                            </div>
                                            <div className="border-x border-gray-200">
                                                <dt className="text-[11px] font-medium uppercase tracking-wide text-gray-500">Seats</dt>
                                                <dd className="mt-0.5 text-sm font-semibold text-gray-900">{v.capacity}</dd>
                                            </div>
                                            <div>
                                                <dt className="text-[11px] font-medium uppercase tracking-wide text-gray-500">Trips</dt>
                                                <dd className="mt-0.5 text-sm font-semibold text-gray-900">{v.bookings_count}</dd>
                                            </div>
                                        </dl>

                                        {v.notes && <p className="mt-3 line-clamp-2 text-sm text-gray-500">{v.notes}</p>}

                                        <div className="mt-auto flex gap-2 pt-5">
                                            <Button
                                                href={route('vehicles.edit', v.id)}
                                                variant="secondary"
                                                size="sm"
                                                icon="pencil"
                                                className="flex-1"
                                            >
                                                Edit
                                            </Button>
                                            <Button
                                                variant="dangerSoft"
                                                size="sm"
                                                icon="trash"
                                                onClick={() => setToDelete(v)}
                                                aria-label={`Delete ${v.name}`}
                                            >
                                                Delete
                                            </Button>
                                        </div>
                                    </div>
                                </Card>
                            ))}
                        </div>
                    )}
                </div>
            </div>

            <Modal show={!!toDelete} onClose={() => setToDelete(null)} maxWidth="md">
                {toDelete && (
                    <div>
                        <div className="flex gap-4 px-6 pt-6">
                            <span className="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-red-100 text-red-600">
                                <Icon name="trash" className="h-6 w-6" />
                            </span>
                            <div>
                                <h2 className="text-lg font-semibold text-gray-900">Delete {toDelete.name}?</h2>
                                <p className="mt-1 text-sm text-gray-500">
                                    {toDelete.bookings_count > 0
                                        ? `This vehicle has ${toDelete.bookings_count} trip record(s), so it can't be deleted. Set its status to "inactive" instead.`
                                        : `${toDelete.plate_number} will be removed permanently. This can't be undone.`}
                                </p>
                            </div>
                        </div>
                        <div className="mt-6 flex flex-col-reverse gap-2 border-t border-gray-100 bg-gray-50 px-6 py-4 sm:flex-row sm:justify-end">
                            <Button variant="secondary" onClick={() => setToDelete(null)}>
                                {toDelete.bookings_count > 0 ? 'Close' : 'Cancel'}
                            </Button>
                            {toDelete.bookings_count > 0 ? (
                                <Button href={route('vehicles.edit', toDelete.id)} icon="pencil">
                                    Edit status
                                </Button>
                            ) : (
                                <Button variant="danger" icon="trash" loading={deleting} onClick={destroy}>
                                    Delete vehicle
                                </Button>
                            )}
                        </div>
                    </div>
                )}
            </Modal>
        </AuthenticatedLayout>
    );
}
