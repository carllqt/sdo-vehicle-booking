<?php

use App\Models\Booking;
use Database\Seeders\DatabaseSeeder;

it('seeds 10 trip requests per status without double-booking a vehicle', function () {
    $this->seed(DatabaseSeeder::class);

    foreach (Booking::STATUSES as $status) {
        expect(Booking::where('status', $status)->count())->toBe(10, "status {$status}");
    }

    expect(Booking::whereNull('reference')->count())->toBe(0)
        ->and(Booking::whereIn('status', ['approved', 'completed'])->whereNull('vehicle_id')->count())->toBe(0);

    $held = Booking::whereIn('status', ['approved', 'completed'])->get();
    foreach ($held as $a) {
        foreach ($held as $b) {
            if ($a->id < $b->id && $a->vehicle_id === $b->vehicle_id) {
                expect($a->departure_at < $b->return_at && $a->return_at > $b->departure_at)
                    ->toBeFalse("trips {$a->id} and {$b->id} overlap on vehicle {$a->vehicle_id}");
            }
        }
    }
});
