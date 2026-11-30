import InputError from '@/Components/InputError';
import InputLabel from '@/Components/InputLabel';
import PrimaryButton from '@/Components/PrimaryButton';
import TextInput from '@/Components/TextInput';
import AuthenticatedLayout from '@/Layouts/AuthenticatedLayout';
import { Head, Link, useForm } from '@inertiajs/react';

export default function Create() {
    const { data, setData, post, processing, errors } = useForm({
        purpose: '',
        destination: '',
        passenger_count: 1,
        passengers: '',
        departure_at: '',
        return_at: '',
    });

    const submit = (e) => {
        e.preventDefault();
        post(route('bookings.store'));
    };

    return (
        <AuthenticatedLayout
            header={
                <h2 className="text-xl font-semibold leading-tight text-gray-800">
                    Request a Trip
                </h2>
            }
        >
            <Head title="Request a Trip" />

            <div className="py-12">
                <div className="mx-auto max-w-3xl sm:px-6 lg:px-8">
                    <form
                        onSubmit={submit}
                        className="space-y-6 bg-white p-6 shadow-sm sm:rounded-lg"
                    >
                        <div>
                            <InputLabel htmlFor="purpose" value="Purpose of travel" />
                            <TextInput
                                id="purpose"
                                className="mt-1 block w-full"
                                value={data.purpose}
                                onChange={(e) => setData('purpose', e.target.value)}
                                isFocused
                                required
                            />
                            <InputError message={errors.purpose} className="mt-2" />
                        </div>

                        <div>
                            <InputLabel htmlFor="destination" value="Destination" />
                            <TextInput
                                id="destination"
                                className="mt-1 block w-full"
                                value={data.destination}
                                onChange={(e) => setData('destination', e.target.value)}
                                required
                            />
                            <InputError message={errors.destination} className="mt-2" />
                        </div>

                        <div className="grid gap-6 sm:grid-cols-2">
                            <div>
                                <InputLabel htmlFor="departure_at" value="Departure" />
                                <TextInput
                                    id="departure_at"
                                    type="datetime-local"
                                    className="mt-1 block w-full"
                                    value={data.departure_at}
                                    onChange={(e) => setData('departure_at', e.target.value)}
                                    required
                                />
                                <InputError message={errors.departure_at} className="mt-2" />
                            </div>
                            <div>
                                <InputLabel htmlFor="return_at" value="Expected return" />
                                <TextInput
                                    id="return_at"
                                    type="datetime-local"
                                    className="mt-1 block w-full"
                                    value={data.return_at}
                                    min={data.departure_at || undefined}
                                    onChange={(e) => setData('return_at', e.target.value)}
                                    required
                                />
                                <InputError message={errors.return_at} className="mt-2" />
                            </div>
                        </div>

                        <div>
                            <InputLabel htmlFor="passenger_count" value="Number of passengers" />
                            <TextInput
                                id="passenger_count"
                                type="number"
                                min="1"
                                className="mt-1 block w-32"
                                value={data.passenger_count}
                                onChange={(e) => setData('passenger_count', e.target.value)}
                                required
                            />
                            <InputError message={errors.passenger_count} className="mt-2" />
                        </div>

                        <div>
                            <InputLabel htmlFor="passengers" value="Names of passengers (optional)" />
                            <textarea
                                id="passengers"
                                rows={3}
                                className="mt-1 block w-full rounded-md border-gray-300 shadow-sm focus:border-indigo-500 focus:ring-indigo-500"
                                value={data.passengers}
                                onChange={(e) => setData('passengers', e.target.value)}
                            />
                            <InputError message={errors.passengers} className="mt-2" />
                        </div>

                        <div className="flex items-center justify-end gap-4">
                            <Link
                                href={route('bookings.index')}
                                className="text-sm text-gray-600 underline hover:text-gray-900"
                            >
                                Cancel
                            </Link>
                            <PrimaryButton disabled={processing}>Submit Request</PrimaryButton>
                        </div>
                    </form>
                </div>
            </div>
        </AuthenticatedLayout>
    );
}
