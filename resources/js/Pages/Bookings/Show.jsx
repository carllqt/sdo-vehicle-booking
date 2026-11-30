import DangerButton from '@/Components/DangerButton';
import InputError from '@/Components/InputError';
import InputLabel from '@/Components/InputLabel';
import PrimaryButton from '@/Components/PrimaryButton';
import SecondaryButton from '@/Components/SecondaryButton';
import StatusBadge, { formatDateTime } from '@/Components/StatusBadge';
import AuthenticatedLayout from '@/Layouts/AuthenticatedLayout';
import { Head, Link, router, useForm } from '@inertiajs/react';

function Row({ label, children }) {
    return (
        <div className="grid grid-cols-3 gap-4 py-3">
            <dt className="text-sm font-medium text-gray-500">{label}</dt>
            <dd className="col-span-2 whitespace-pre-line text-sm text-gray-900">
                {children || <span className="text-gray-400">—</span>}
            </dd>
        </div>
    );
}

function AdminActions({ booking, vehicles }) {
    const approveForm = useForm({ vehicle_id: '', admin_remarks: '' });
    const rejectForm = useForm({ admin_remarks: '' });

    if (booking.status === 'approved') {
        return (
            <div className="bg-white p-6 shadow-sm sm:rounded-lg">
                <PrimaryButton
                    onClick={() => {
                        if (confirm('Mark this trip as completed?')) {
                            router.patch(route('bookings.complete', booking.id), {}, { preserveScroll: true });
                        }
                    }}
                >
                    Mark as Completed
                </PrimaryButton>
            </div>
        );
    }

    if (booking.status !== 'pending') return null;

    const selected = vehicles.find((v) => String(v.id) === String(approveForm.data.vehicle_id));

    return (
        <div className="grid gap-6 md:grid-cols-2">
            <form
                onSubmit={(e) => {
                    e.preventDefault();
                    approveForm.patch(route('bookings.approve', booking.id), { preserveScroll: true });
                }}
                className="space-y-4 bg-white p-6 shadow-sm sm:rounded-lg"
            >
                <h3 className="font-semibold text-gray-800">Approve &amp; assign vehicle</h3>
                <div>
                    <InputLabel htmlFor="vehicle_id" value="Vehicle" />
                    <select
                        id="vehicle_id"
                        className="mt-1 block w-full rounded-md border-gray-300 shadow-sm focus:border-indigo-500 focus:ring-indigo-500"
                        value={approveForm.data.vehicle_id}
                        onChange={(e) => approveForm.setData('vehicle_id', e.target.value)}
                        required
                    >
                        <option value="">Select a vehicle…</option>
                        {vehicles.map((v) => (
                            <option key={v.id} value={v.id}>
                                {v.label}
                                {v.busy ? ' — already booked' : ''}
                            </option>
                        ))}
                    </select>
                    {selected?.busy && (
                        <p className="mt-2 text-sm text-yellow-700">
                            This vehicle already has an approved trip in this time window.
                        </p>
                    )}
                    <InputError message={approveForm.errors.vehicle_id} className="mt-2" />
                </div>
                <div>
                    <InputLabel htmlFor="approve_remarks" value="Remarks (optional)" />
                    <textarea
                        id="approve_remarks"
                        rows={2}
                        className="mt-1 block w-full rounded-md border-gray-300 shadow-sm focus:border-indigo-500 focus:ring-indigo-500"
                        value={approveForm.data.admin_remarks}
                        onChange={(e) => approveForm.setData('admin_remarks', e.target.value)}
                    />
                </div>
                <PrimaryButton disabled={approveForm.processing}>Approve</PrimaryButton>
            </form>

            <form
                onSubmit={(e) => {
                    e.preventDefault();
                    rejectForm.patch(route('bookings.reject', booking.id), { preserveScroll: true });
                }}
                className="space-y-4 bg-white p-6 shadow-sm sm:rounded-lg"
            >
                <h3 className="font-semibold text-gray-800">Reject request</h3>
                <div>
                    <InputLabel htmlFor="reject_remarks" value="Reason" />
                    <textarea
                        id="reject_remarks"
                        rows={4}
                        className="mt-1 block w-full rounded-md border-gray-300 shadow-sm focus:border-indigo-500 focus:ring-indigo-500"
                        value={rejectForm.data.admin_remarks}
                        onChange={(e) => rejectForm.setData('admin_remarks', e.target.value)}
                        required
                    />
                    <InputError message={rejectForm.errors.admin_remarks} className="mt-2" />
                </div>
                <DangerButton disabled={rejectForm.processing}>Reject</DangerButton>
            </form>
        </div>
    );
}

export default function Show({ booking, vehicles, can }) {
    return (
        <AuthenticatedLayout
            header={
                <div className="flex items-center justify-between">
                    <h2 className="text-xl font-semibold leading-tight text-gray-800">
                        Trip Request #{booking.id}
                    </h2>
                    <StatusBadge status={booking.status} />
                </div>
            }
        >
            <Head title={`Trip Request #${booking.id}`} />

            <div className="py-12">
                <div className="mx-auto max-w-4xl space-y-6 sm:px-6 lg:px-8">
                    <div className="bg-white p-6 shadow-sm sm:rounded-lg">
                        <dl className="divide-y divide-gray-100">
                            <Row label="Requested by">
                                {booking.user?.name}
                                {booking.user?.position && `, ${booking.user.position}`}
                                {booking.user?.office && ` — ${booking.user.office}`}
                            </Row>
                            <Row label="Purpose">{booking.purpose}</Row>
                            <Row label="Destination">{booking.destination}</Row>
                            <Row label="Departure">{formatDateTime(booking.departure_at)}</Row>
                            <Row label="Expected return">{formatDateTime(booking.return_at)}</Row>
                            <Row label="Passengers">
                                {`${booking.passenger_count}`}
                                {booking.passengers && `\n${booking.passengers}`}
                            </Row>
                            <Row label="Vehicle">
                                {booking.vehicle &&
                                    `${booking.vehicle.name} (${booking.vehicle.plate_number})`}
                            </Row>
                            <Row label="Motorpool remarks">{booking.admin_remarks}</Row>
                            {booking.approver && (
                                <Row label="Acted on by">
                                    {booking.approver.name} · {formatDateTime(booking.approved_at)}
                                </Row>
                            )}
                            <Row label="Filed on">{formatDateTime(booking.created_at)}</Row>
                        </dl>

                        <div className="mt-6 flex items-center justify-between">
                            <Link
                                href={route('bookings.index')}
                                className="text-sm text-gray-600 underline hover:text-gray-900"
                            >
                                ← Back to list
                            </Link>
                            {can.cancel && (
                                <SecondaryButton
                                    onClick={() => {
                                        if (confirm('Cancel this trip request?')) {
                                            router.patch(route('bookings.cancel', booking.id), {}, { preserveScroll: true });
                                        }
                                    }}
                                >
                                    Cancel Request
                                </SecondaryButton>
                            )}
                        </div>
                    </div>

                    {can.manage && <AdminActions booking={booking} vehicles={vehicles} />}
                </div>
            </div>
        </AuthenticatedLayout>
    );
}
