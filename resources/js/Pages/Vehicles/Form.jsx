import Icon from '@/Components/Icon';
import { Button, Card, CardHeader, Field, Input, PageHeader, Textarea } from '@/Components/UI';
import AuthenticatedLayout from '@/Layouts/AuthenticatedLayout';
import { Head, useForm } from '@inertiajs/react';

const types = ['Van', 'SUV', 'Pickup', 'Sedan', 'Bus'];

const statusInfo = {
    available: ['check', 'Available', 'Can be assigned to trips', 'emerald'],
    maintenance: ['wrench', 'Maintenance', 'Temporarily not bookable', 'amber'],
    inactive: ['ban', 'Inactive', 'Retired or out of service', 'slate'],
};

const ring = {
    emerald: 'border-emerald-500 bg-emerald-50 ring-2 ring-emerald-500/20',
    amber: 'border-amber-500 bg-amber-50 ring-2 ring-amber-500/20',
    slate: 'border-slate-500 bg-slate-50 ring-2 ring-slate-500/20',
};
const iconTone = {
    emerald: 'bg-emerald-100 text-emerald-700',
    amber: 'bg-amber-100 text-amber-700',
    slate: 'bg-slate-200 text-slate-700',
};

export default function Form({ vehicle = null, statuses }) {
    const editing = vehicle !== null;
    const { data, setData, post, put, processing, errors, isDirty } = useForm({
        name: vehicle?.name ?? '',
        plate_number: vehicle?.plate_number ?? '',
        type: vehicle?.type ?? '',
        capacity: vehicle?.capacity ?? 4,
        status: vehicle?.status ?? 'available',
        notes: vehicle?.notes ?? '',
    });

    const submit = (e) => {
        e.preventDefault();
        editing ? put(route('vehicles.update', vehicle.id)) : post(route('vehicles.store'));
    };

    const title = editing ? `Edit ${vehicle.name}` : 'Add Vehicle';

    return (
        <AuthenticatedLayout>
            <Head title={title} />

            <div className="py-8">
                <div className="mx-auto max-w-3xl space-y-6 px-4 sm:px-6 lg:px-8">
                    <PageHeader
                        back={route('vehicles.index')}
                        title={title}
                        subtitle={editing ? vehicle.plate_number : 'Register a vehicle that employees can book'}
                    />

                    <form onSubmit={submit} className="space-y-6">
                        <Card>
                            <CardHeader icon="truck" title="Vehicle information" />
                            <div className="grid gap-5 p-5 sm:grid-cols-2">
                                <Field label="Make / model" htmlFor="name" required error={errors.name} className="sm:col-span-2">
                                    <Input
                                        id="name"
                                        value={data.name}
                                        error={errors.name}
                                        onChange={(e) => setData('name', e.target.value)}
                                        placeholder="e.g. Toyota Hiace"
                                        autoFocus
                                        required
                                    />
                                </Field>
                                <Field label="Plate number" htmlFor="plate_number" required error={errors.plate_number}>
                                    <Input
                                        id="plate_number"
                                        value={data.plate_number}
                                        error={errors.plate_number}
                                        onChange={(e) => setData('plate_number', e.target.value.toUpperCase())}
                                        placeholder="ABC-1234"
                                        className="font-mono uppercase tracking-wider"
                                        required
                                    />
                                </Field>
                                <Field label="Seating capacity" htmlFor="capacity" required error={errors.capacity}>
                                    <Input
                                        id="capacity"
                                        type="number"
                                        min="1"
                                        max="60"
                                        value={data.capacity}
                                        error={errors.capacity}
                                        onChange={(e) => setData('capacity', e.target.value)}
                                        required
                                    />
                                </Field>
                                <Field label="Type" htmlFor="type" error={errors.type} className="sm:col-span-2">
                                    <div className="flex flex-wrap gap-2">
                                        {types.map((t) => (
                                            <button
                                                key={t}
                                                type="button"
                                                onClick={() => setData('type', data.type === t ? '' : t)}
                                                className={
                                                    'rounded-lg px-3 py-1.5 text-sm font-medium ring-1 ring-inset transition ' +
                                                    (data.type === t
                                                        ? 'bg-blue-600 text-white ring-blue-600'
                                                        : 'bg-white text-gray-700 ring-gray-300 hover:bg-gray-50')
                                                }
                                            >
                                                {t}
                                            </button>
                                        ))}
                                        <Input
                                            id="type"
                                            value={types.includes(data.type) ? '' : data.type}
                                            onChange={(e) => setData('type', e.target.value)}
                                            placeholder="Other…"
                                            className="w-32 py-1.5"
                                        />
                                    </div>
                                </Field>
                            </div>
                        </Card>

                        <Card>
                            <CardHeader icon="signal" title="Status" subtitle="Only available vehicles can be assigned" />
                            <div className="grid gap-3 p-5 sm:grid-cols-3">
                                {statuses.map((s) => {
                                    const [icon, label, text, tone] = statusInfo[s] ?? ['info', s, '', 'slate'];
                                    const active = data.status === s;
                                    return (
                                        <label
                                            key={s}
                                            className={
                                                'flex cursor-pointer flex-col gap-2 rounded-xl border p-4 transition ' +
                                                (active ? ring[tone] : 'border-gray-200 hover:border-gray-300 hover:bg-gray-50')
                                            }
                                        >
                                            <input
                                                type="radio"
                                                name="status"
                                                value={s}
                                                checked={active}
                                                onChange={() => setData('status', s)}
                                                className="sr-only"
                                            />
                                            <span className={'inline-flex h-9 w-9 items-center justify-center rounded-lg ' + iconTone[tone]}>
                                                <Icon name={icon} className="h-5 w-5" />
                                            </span>
                                            <span className="text-sm font-semibold text-gray-900">{label}</span>
                                            <span className="text-xs text-gray-500">{text}</span>
                                        </label>
                                    );
                                })}
                            </div>
                            {errors.status && <p className="px-5 pb-4 text-sm text-red-600">{errors.status}</p>}
                        </Card>

                        <Card>
                            <CardHeader icon="chat" title="Notes" />
                            <div className="p-5">
                                <Field hint="Optional. E.g. registration expiry, last service date." error={errors.notes}>
                                    <Textarea
                                        rows={3}
                                        value={data.notes}
                                        onChange={(e) => setData('notes', e.target.value)}
                                        aria-label="Notes"
                                    />
                                </Field>
                            </div>
                        </Card>

                        <div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
                            <Button href={route('vehicles.index')} variant="secondary">
                                Cancel
                            </Button>
                            <Button type="submit" icon="check" loading={processing} disabled={editing && !isDirty}>
                                {editing ? 'Save changes' : 'Add vehicle'}
                            </Button>
                        </div>
                    </form>
                </div>
            </div>
        </AuthenticatedLayout>
    );
}
