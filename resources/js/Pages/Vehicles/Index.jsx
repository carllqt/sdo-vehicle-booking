import StatusBadge from '@/Components/StatusBadge';
import AuthenticatedLayout from '@/Layouts/AuthenticatedLayout';
import { Head, Link, router } from '@inertiajs/react';

export default function Index({ vehicles }) {
    const destroy = (v) => {
        if (confirm(`Delete ${v.name} (${v.plate_number})?`)) {
            router.delete(route('vehicles.destroy', v.id), { preserveScroll: true });
        }
    };

    return (
        <AuthenticatedLayout
            header={
                <div className="flex items-center justify-between">
                    <h2 className="text-xl font-semibold leading-tight text-gray-800">
                        Vehicles
                    </h2>
                    <Link
                        href={route('vehicles.create')}
                        className="inline-flex items-center rounded-md border border-transparent bg-gray-800 px-4 py-2 text-xs font-semibold uppercase tracking-widest text-white transition hover:bg-gray-700"
                    >
                        Add Vehicle
                    </Link>
                </div>
            }
        >
            <Head title="Vehicles" />

            <div className="py-12">
                <div className="mx-auto max-w-7xl sm:px-6 lg:px-8">
                    <div className="overflow-x-auto bg-white shadow-sm sm:rounded-lg">
                        <table className="min-w-full divide-y divide-gray-200 text-sm">
                            <thead className="bg-gray-50 text-left text-xs font-medium uppercase tracking-wider text-gray-500">
                                <tr>
                                    <th className="px-6 py-3">Vehicle</th>
                                    <th className="px-6 py-3">Plate no.</th>
                                    <th className="px-6 py-3">Type</th>
                                    <th className="px-6 py-3">Capacity</th>
                                    <th className="px-6 py-3">Status</th>
                                    <th className="px-6 py-3">Trips</th>
                                    <th className="px-6 py-3"></th>
                                </tr>
                            </thead>
                            <tbody className="divide-y divide-gray-100">
                                {vehicles.length === 0 && (
                                    <tr>
                                        <td colSpan={7} className="px-6 py-6 text-center text-gray-500">
                                            No vehicles yet.
                                        </td>
                                    </tr>
                                )}
                                {vehicles.map((v) => (
                                    <tr key={v.id}>
                                        <td className="px-6 py-4 font-medium text-gray-900">{v.name}</td>
                                        <td className="px-6 py-4">{v.plate_number}</td>
                                        <td className="px-6 py-4">{v.type}</td>
                                        <td className="px-6 py-4">{v.capacity}</td>
                                        <td className="px-6 py-4">
                                            <StatusBadge status={v.status} />
                                        </td>
                                        <td className="px-6 py-4">{v.bookings_count}</td>
                                        <td className="whitespace-nowrap px-6 py-4 text-right">
                                            <Link
                                                href={route('vehicles.edit', v.id)}
                                                className="text-indigo-600 hover:text-indigo-900"
                                            >
                                                Edit
                                            </Link>
                                            <button
                                                onClick={() => destroy(v)}
                                                className="ms-4 text-red-600 hover:text-red-900"
                                            >
                                                Delete
                                            </button>
                                        </td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>
                </div>
            </div>
        </AuthenticatedLayout>
    );
}
