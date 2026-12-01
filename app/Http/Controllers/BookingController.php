<?php

namespace App\Http\Controllers;

use App\Models\Booking;
use App\Models\Vehicle;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\Rule;
use Illuminate\Validation\ValidationException;
use Inertia\Inertia;
use Inertia\Response;

class BookingController extends Controller
{
    public function index(Request $request): Response
    {
        $user = $request->user();
        $status = $request->query('status');
        $search = trim((string) $request->query('q', ''));

        $visible = fn () => Booking::query()
            ->when(! $user->isAdmin(), fn ($q) => $q->where('user_id', $user->id));

        $bookings = $visible()
            ->with('vehicle:id,name,plate_number')
            ->when(in_array($status, Booking::STATUSES, true), fn ($q) => $q->where('status', $status))
            ->when($search !== '', fn ($q) => $q->where(function ($q) use ($search) {
                $q->where('destination', 'like', "%{$search}%")
                    ->orWhere('purpose', 'like', "%{$search}%")
                    ->orWhere('requester_name', 'like', "%{$search}%")
                    ->orWhere('requester_office', 'like', "%{$search}%")
                    ->orWhere('reference', 'like', "%{$search}%");
            }))
            // Pending first so the admin sees what needs action, then by departure.
            ->orderByRaw("case when status = 'pending' then 0 else 1 end")
            ->orderByDesc('departure_at')
            ->paginate(15)
            ->withQueryString();

        if ($user->isAdmin()) {
            $bookings->getCollection()->each(function (Booking $b) {
                if ($b->status === 'pending') {
                    $b->setAttribute('busy_vehicle_ids', $this->busyVehicleIds($b));
                }
            });
        }

        return Inertia::render('Bookings/Index', [
            'bookings' => $bookings,
            'filters' => ['status' => $status, 'q' => $search],
            'statuses' => Booking::STATUSES,
            'counts' => $visible()->selectRaw('status, count(*) as total')->groupBy('status')->pluck('total', 'status'),
            'vehicles' => $user->isAdmin() ? $this->assignableVehicles() : [],
        ]);
    }

    /** IDs of vehicles already on an approved trip that overlaps this booking. */
    private function busyVehicleIds(Booking $booking): array
    {
        return Booking::overlapping($booking->departure_at, $booking->return_at)
            ->whereKeyNot($booking->id)
            ->whereNotNull('vehicle_id')
            ->pluck('vehicle_id')
            ->map(fn ($id) => (int) $id)
            ->unique()->values()->all();
    }

    private function assignableVehicles()
    {
        return Vehicle::where('status', 'available')->orderBy('name')
            ->get(['id', 'name', 'plate_number', 'type', 'capacity']);
    }

    public function show(Request $request, Booking $booking): Response
    {
        $user = $request->user();
        abort_unless($user->isAdmin() || $booking->user_id == $user->id, 403);

        $booking->load(['vehicle', 'approver:id,name']);

        $vehicles = [];
        if ($user->isAdmin() && $booking->status === 'pending') {
            $booking->setAttribute('busy_vehicle_ids', $this->busyVehicleIds($booking));
            $vehicles = $this->assignableVehicles();
        }

        return Inertia::render('Bookings/Show', [
            'booking' => $booking,
            'vehicles' => $vehicles,
            'can' => [
                'cancel' => $booking->status === 'pending' && $booking->user_id == $user->id,
                'manage' => $user->isAdmin(),
            ],
        ]);
    }

    public function approve(Request $request, Booking $booking): RedirectResponse
    {
        $data = $request->validate([
            'vehicle_id' => ['required', Rule::exists('vehicles', 'id')->where('status', 'available')],
            'admin_remarks' => ['nullable', 'string', 'max:2000'],
        ]);

        if ($booking->status !== 'pending') {
            return back()->with('error', 'Only pending requests can be approved.');
        }

        DB::transaction(function () use ($booking, $data, $request) {
            // Lock the vehicle row so two admins cannot approve conflicting trips at the same moment.
            Vehicle::whereKey($data['vehicle_id'])->lockForUpdate()->first();

            $conflict = Booking::overlapping($booking->departure_at, $booking->return_at)
                ->where('vehicle_id', $data['vehicle_id'])
                ->whereKeyNot($booking->id)
                ->exists();

            if ($conflict) {
                throw ValidationException::withMessages([
                    'vehicle_id' => 'This vehicle already has an approved trip that overlaps this schedule.',
                ]);
            }

            $booking->update([
                'vehicle_id' => $data['vehicle_id'],
                'admin_remarks' => $data['admin_remarks'] ?? null,
                'status' => 'approved',
                'approved_by' => $request->user()->id,
                'approved_at' => now(),
            ]);
        });

        return back()->with('success', 'Trip request approved.');
    }

    public function reject(Request $request, Booking $booking): RedirectResponse
    {
        $data = $request->validate([
            'admin_remarks' => ['required', 'string', 'max:2000'],
        ]);

        if ($booking->status !== 'pending') {
            return back()->with('error', 'Only pending requests can be rejected.');
        }

        $booking->update([
            'status' => 'rejected',
            'admin_remarks' => $data['admin_remarks'],
            'approved_by' => $request->user()->id,
            'approved_at' => now(),
        ]);

        return back()->with('success', 'Trip request rejected.');
    }

    public function cancel(Request $request, Booking $booking): RedirectResponse
    {
        abort_unless($booking->user_id == $request->user()->id, 403);

        if ($booking->status !== 'pending') {
            return back()->with('error', 'Only pending requests can be cancelled.');
        }

        $booking->update(['status' => 'cancelled']);

        return back()->with('success', 'Trip request cancelled.');
    }

    public function complete(Booking $booking): RedirectResponse
    {
        if ($booking->status !== 'approved') {
            return back()->with('error', 'Only approved trips can be marked completed.');
        }

        $booking->update(['status' => 'completed']);

        return back()->with('success', 'Trip marked as completed.');
    }
}
