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
            ->with(['user:id,name', 'vehicle:id,name,plate_number'])
            ->whereIn('status', ['pending', 'approved'])
            ->where('return_at', '>=', now())
            ->orderBy('departure_at')
            ->limit(8)
            ->get();

        return Inertia::render('Dashboard', [
            'stats' => $stats,
            'upcoming' => $upcoming,
        ]);
    }
}
