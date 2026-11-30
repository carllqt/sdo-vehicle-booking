import InputError from '@/Components/InputError';
import InputLabel from '@/Components/InputLabel';
import PrimaryButton from '@/Components/PrimaryButton';
import TextInput from '@/Components/TextInput';
import AuthenticatedLayout from '@/Layouts/AuthenticatedLayout';
import { Head, Link, useForm } from '@inertiajs/react';

export default function Form({ vehicle = null, statuses }) {
    const editing = vehicle !== null;
    const { data, setData, post, put, processing, errors } = useForm({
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

    const field = (name, label, props = {}) => (
        <div>
            <InputLabel htmlFor={name} value={label} />
            <TextInput
                id={name}
                className="mt-1 block w-full"
                value={data[name]}
                onChange={(e) => setData(name, e.target.value)}
                {...props}
            />
            <InputError message={errors[name]} className="mt-2" />
        </div>
    );

    return (
        <AuthenticatedLayout
            header={
                <h2 className="text-xl font-semibold leading-tight text-gray-800">{title}</h2>
            }
        >
            <Head title={title} />

            <div className="py-12">
                <div className="mx-auto max-w-2xl sm:px-6 lg:px-8">
                    <form onSubmit={submit} className="space-y-6 bg-white p-6 shadow-sm sm:rounded-lg">
                        {field('name', 'Make / model (e.g. Toyota Hiace)', { required: true, isFocused: true })}
                        <div className="grid gap-6 sm:grid-cols-2">
                            {field('plate_number', 'Plate number', { required: true })}
                            {field('type', 'Type (Van, SUV, Pickup…)')}
                        </div>
                        <div className="grid gap-6 sm:grid-cols-2">
                            {field('capacity', 'Seating capacity', { type: 'number', min: 1, required: true })}
                            <div>
                                <InputLabel htmlFor="status" value="Status" />
                                <select
                                    id="status"
                                    className="mt-1 block w-full rounded-md border-gray-300 capitalize shadow-sm focus:border-indigo-500 focus:ring-indigo-500"
                                    value={data.status}
                                    onChange={(e) => setData('status', e.target.value)}
                                >
                                    {statuses.map((s) => (
                                        <option key={s} value={s}>
                                            {s}
                                        </option>
                                    ))}
                                </select>
                                <InputError message={errors.status} className="mt-2" />
                            </div>
                        </div>
                        <div>
                            <InputLabel htmlFor="notes" value="Notes (optional)" />
                            <textarea
                                id="notes"
                                rows={3}
                                className="mt-1 block w-full rounded-md border-gray-300 shadow-sm focus:border-indigo-500 focus:ring-indigo-500"
                                value={data.notes}
                                onChange={(e) => setData('notes', e.target.value)}
                            />
                            <InputError message={errors.notes} className="mt-2" />
                        </div>
                        <div className="flex items-center justify-end gap-4">
                            <Link
                                href={route('vehicles.index')}
                                className="text-sm text-gray-600 underline hover:text-gray-900"
                            >
                                Cancel
                            </Link>
                            <PrimaryButton disabled={processing}>
                                {editing ? 'Save Changes' : 'Add Vehicle'}
                            </PrimaryButton>
                        </div>
                    </form>
                </div>
            </div>
        </AuthenticatedLayout>
    );
}
