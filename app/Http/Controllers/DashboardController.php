<?php

namespace App\Http\Controllers;

use App\Models\Booking;
use App\Models\Vehicle;
use Illuminate\Http\Request;
use Inertia\Inertia;
use Inertia\Response;

class DashboardController extends Controller
{
    public function __invoke(Request $request): Response
    {
        $user = $request->user();
        $scope = fn () => Booking::query()->when(! $user->isAdmin(), fn ($q) => $q->where('user_id', $user->id));

        $stats = [
            'pending' => $scope()->where('status', 'pending')->count(),
            'upcoming' => $scope()->where('status', 'approved')->where('departure_at', '>=', now())->count(),
            'completed' => $scope()->where('status', 'completed')->count(),
        ];

        if ($user->isAdmin()) {
            $stats['today'] = Booking::overlapping(now()->startOfDay(), now()->endOfDay())->count();
            $stats['vehicles_available'] = Vehicle::where('status', 'available')->count();
            $stats['vehicles_total'] = Vehicle::count();
        }

        $upcoming = $scope()
            ->with('vehicle:id,name,plate_number')
            ->whereIn('status', ['pending', 'approved'])
            ->where('return_at', '>=', now())
            ->orderBy('departure_at')
            ->limit(8)
            ->get();

        $fleet = [];
        if ($user->isAdmin()) {
            $onTrip = Booking::overlapping(now(), now()->addMinute())->pluck('vehicle_id')->filter()->all();
            $nextTrips = Booking::where('status', 'approved')->where('departure_at', '>', now())
                ->orderBy('departure_at')->get(['vehicle_id', 'departure_at'])
                ->unique('vehicle_id')->keyBy('vehicle_id');

            $fleet = Vehicle::orderBy('name')->get()->map(fn (Vehicle $v) => [
                'id' => $v->id,
                'name' => $v->name,
                'plate_number' => $v->plate_number,
                'type' => $v->type,
                'capacity' => $v->capacity,
                'status' => $v->status,
                'on_trip' => in_array($v->id, $onTrip),
                'next_trip' => $nextTrips->get($v->id)?->departure_at?->format('Y-m-d H:i'),
            ]);
        }

        return Inertia::render('Dashboard', [
            'stats' => $stats,
            'upcoming' => $upcoming,
            'fleet' => $fleet,
        ]);
    }
}
