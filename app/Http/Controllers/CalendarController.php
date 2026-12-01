<?php

namespace App\Http\Controllers;

use App\Models\Booking;
use Carbon\CarbonImmutable;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

/**
 * Trip schedule feed for the month calendars (public request page and admin dashboard).
 * Everyone sees when and where trips go; admins also get requester names and links.
 */
class CalendarController extends Controller
{
    public function __invoke(Request $request): JsonResponse
    {
        $request->validate([
            'start' => ['required', 'date'],
            'end' => ['required', 'date', 'after:start'],
        ]);

        $start = CarbonImmutable::parse($request->query('start'))->startOfDay();
        $end = CarbonImmutable::parse($request->query('end'))->endOfDay();
        abort_if($start->diffInDays($end) > 62, 422, 'Range too large.');

        $isAdmin = (bool) $request->user()?->isAdmin();

        $events = Booking::with('vehicle:id,name,plate_number')
            ->whereIn('status', ['pending', 'approved', 'completed'])
            ->where('departure_at', '<=', $end)
            ->where('return_at', '>=', $start)
            ->orderBy('departure_at')
            ->get()
            ->map(fn (Booking $b) => array_filter([
                'id' => $b->id,
                'title' => $b->destination,
                'purpose' => $b->purpose,
                'office' => $b->requester_office,
                'start' => $b->departure_at->format('Y-m-d H:i'),
                'end' => $b->return_at->format('Y-m-d H:i'),
                'status' => $b->status,
                'vehicle' => $b->vehicle ? "{$b->vehicle->name} ({$b->vehicle->plate_number})" : null,
                'passengers' => $b->passenger_count,
                'requester' => $isAdmin ? $b->requester_name : null,
                'url' => $isAdmin ? route('bookings.show', $b) : null,
            ], fn ($v) => $v !== null));

        return response()->json($events);
    }
}
