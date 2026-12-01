<?php

namespace App\Http\Controllers;

use App\Models\Booking;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Inertia\Inertia;
use Inertia\Response;

/**
 * Public trip request form. The app runs on the office network only, so employees
 * file requests without logging in and track them with a reference code.
 */
class TripRequestController extends Controller
{
    public function create(Request $request): Response
    {
        $ref = strtoupper(trim((string) $request->query('ref', '')));
        $lookup = null;

        if ($ref !== '') {
            $booking = Booking::with('vehicle:id,name,plate_number')->where('reference', $ref)->first();
            $lookup = $booking ? $this->publicView($booking) : ['not_found' => $ref];
        }

        return Inertia::render('TripRequest', [
            'lookup' => $lookup,
            'submitted' => $request->boolean('submitted') && $lookup && ! isset($lookup['not_found']),
        ]);
    }

    public function store(Request $request): RedirectResponse
    {
        // Honeypot: real users never see or fill this field.
        if ($request->filled('website')) {
            return redirect()->route('request.create');
        }

        $data = $request->validate([
            'requester_name' => ['required', 'string', 'max:255'],
            'requester_office' => ['required', 'string', 'max:255'],
            'requester_position' => ['nullable', 'string', 'max:255'],
            'requester_contact' => ['nullable', 'string', 'max:50'],
            'purpose' => ['required', 'string', 'max:255'],
            'destination' => ['required', 'string', 'max:255'],
            'passenger_count' => ['required', 'integer', 'min:1', 'max:50'],
            'passengers' => ['nullable', 'string', 'max:2000'],
            'departure_at' => ['required', 'date', 'after:now'],
            'return_at' => ['required', 'date', 'after:departure_at'],
        ], [], [
            'requester_name' => 'name',
            'requester_office' => 'office',
            'departure_at' => 'departure',
            'return_at' => 'return',
        ]);

        $booking = Booking::create($data + [
            'status' => 'pending',
            'user_id' => $request->user()?->id,
        ]);

        return redirect()->route('request.create', ['ref' => $booking->reference, 'submitted' => 1]);
    }

    /** The requester can withdraw a request with its reference code while it is still pending. */
    public function cancel(string $reference): RedirectResponse
    {
        $booking = Booking::where('reference', strtoupper($reference))->firstOrFail();

        if ($booking->status !== 'pending') {
            return back()->with('error', 'Only pending requests can be cancelled.');
        }

        $booking->update(['status' => 'cancelled']);

        return redirect()->route('request.create', ['ref' => $booking->reference])
            ->with('success', 'Your trip request was cancelled.');
    }

    /** Fields safe to show to anyone who has the reference code. */
    private function publicView(Booking $b): array
    {
        return [
            'reference' => $b->reference,
            'status' => $b->status,
            'requester_name' => $b->requester_name,
            'requester_office' => $b->requester_office,
            'purpose' => $b->purpose,
            'destination' => $b->destination,
            'passenger_count' => $b->passenger_count,
            'departure_at' => $b->departure_at?->format('Y-m-d H:i'),
            'return_at' => $b->return_at?->format('Y-m-d H:i'),
            'vehicle' => $b->vehicle ? "{$b->vehicle->name} ({$b->vehicle->plate_number})" : null,
            'admin_remarks' => $b->admin_remarks,
            'created_at' => $b->created_at?->format('Y-m-d H:i'),
        ];
    }
}
