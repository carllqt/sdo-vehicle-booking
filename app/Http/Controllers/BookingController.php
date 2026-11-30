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

        $bookings = Booking::query()
            ->with(['user:id,name,office', 'vehicle:id,name,plate_number'])
            ->when(! $user->isAdmin(), fn ($q) => $q->where('user_id', $user->id))
            ->when(in_array($status, Booking::STATUSES, true), fn ($q) => $q->where('status', $status))
            ->orderByDesc('departure_at')
            ->paginate(15)
            ->withQueryString();

        return Inertia::render('Bookings/Index', [
            'bookings' => $bookings,
            'filters' => ['status' => $status],
            'statuses' => Booking::STATUSES,
        ]);
    }

    public function create(): Response
    {
        return Inertia::render('Bookings/Create');
    }

    public function store(Request $request): RedirectResponse
    {
        $data = $request->validate([
            'purpose' => ['required', 'string', 'max:255'],
            'destination' => ['required', 'string', 'max:255'],
            'passenger_count' => ['required', 'integer', 'min:1', 'max:50'],
            'passengers' => ['nullable', 'string', 'max:2000'],
            'departure_at' => ['required', 'date', 'after:now'],
            'return_at' => ['required', 'date', 'after:departure_at'],
        ]);

        $booking = $request->user()->bookings()->create($data + ['status' => 'pending']);

        return redirect()->route('bookings.show', $booking)
            ->with('success', 'Trip request submitted. Please wait for Motorpool approval.');
    }

    public function show(Request $request, Booking $booking): Response
    {
        $user = $request->user();
        abort_unless($user->isAdmin() || $booking->user_id == $user->id, 403);

        $booking->load(['user:id,name,email,office,position', 'vehicle', 'approver:id,name']);

        $vehicles = [];
        if ($user->isAdmin() && $booking->status === 'pending') {
            // In-service vehicles, flagged when they already have an overlapping approved trip.
            $busy = Booking::overlapping($booking->departure_at, $booking->return_at)
                ->whereNotNull('vehicle_id')
                ->pluck('vehicle_id')
                ->all();

            $vehicles = Vehicle::where('status', 'available')->orderBy('name')->get()
                ->map(fn (Vehicle $v) => [
                    'id' => $v->id,
                    'label' => "{$v->name} ({$v->plate_number}) - {$v->capacity} seats",
                    'busy' => in_array($v->id, $busy),
                ]);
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
