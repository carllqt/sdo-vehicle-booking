<?php

use App\Models\Booking;
use App\Models\User;
use App\Models\Vehicle;

function admin(): User
{
    return User::factory()->create(['role' => 'admin']);
}

function employee(): User
{
    return User::factory()->create(['role' => 'employee']);
}

it('lets an employee file a trip request', function () {
    $user = employee();
    $departure = now()->addDays(3)->setTime(8, 0);

    $this->actingAs($user)
        ->post(route('bookings.store'), [
            'purpose' => 'School monitoring',
            'destination' => 'Ilagan East District',
            'passenger_count' => 3,
            'departure_at' => $departure->format('Y-m-d\TH:i'),
            'return_at' => $departure->copy()->addHours(6)->format('Y-m-d\TH:i'),
        ])
        ->assertRedirect()
        ->assertSessionHasNoErrors();

    $booking = Booking::sole();
    expect($booking->user_id)->toBe($user->id)
        ->and($booking->status)->toBe('pending')
        ->and($booking->vehicle_id)->toBeNull();
});

it('rejects a trip whose return is before departure', function () {
    $departure = now()->addDays(3);

    $this->actingAs(employee())
        ->post(route('bookings.store'), [
            'purpose' => 'Meeting',
            'destination' => 'Cauayan',
            'passenger_count' => 1,
            'departure_at' => $departure->format('Y-m-d\TH:i'),
            'return_at' => $departure->copy()->subHour()->format('Y-m-d\TH:i'),
        ])
        ->assertSessionHasErrors('return_at');

    expect(Booking::count())->toBe(0);
});

it('lets an admin approve a request and assign a vehicle', function () {
    $admin = admin();
    $vehicle = Vehicle::factory()->create();
    $booking = Booking::factory()->create();

    $this->actingAs($admin)
        ->patch(route('bookings.approve', $booking), ['vehicle_id' => $vehicle->id])
        ->assertSessionHasNoErrors();

    $booking->refresh();
    expect($booking->status)->toBe('approved')
        ->and($booking->vehicle_id)->toBe($vehicle->id)
        ->and($booking->approved_by)->toBe($admin->id);
});

it('blocks approval when the vehicle has an overlapping approved trip', function () {
    $vehicle = Vehicle::factory()->create();
    $start = now()->addDays(5)->setTime(8, 0);

    Booking::factory()->create([
        'vehicle_id' => $vehicle->id,
        'status' => 'approved',
        'departure_at' => $start,
        'return_at' => $start->copy()->addHours(8),
    ]);

    $overlapping = Booking::factory()->create([
        'departure_at' => $start->copy()->addHours(4),
        'return_at' => $start->copy()->addHours(10),
    ]);

    $this->actingAs(admin())
        ->patch(route('bookings.approve', $overlapping), ['vehicle_id' => $vehicle->id])
        ->assertSessionHasErrors('vehicle_id');

    expect($overlapping->refresh()->status)->toBe('pending');
});

it('allows back-to-back trips on the same vehicle', function () {
    $vehicle = Vehicle::factory()->create();
    $start = now()->addDays(5)->setTime(8, 0);

    Booking::factory()->create([
        'vehicle_id' => $vehicle->id,
        'status' => 'approved',
        'departure_at' => $start,
        'return_at' => $start->copy()->addHours(4),
    ]);

    $next = Booking::factory()->create([
        'departure_at' => $start->copy()->addHours(4),
        'return_at' => $start->copy()->addHours(8),
    ]);

    $this->actingAs(admin())
        ->patch(route('bookings.approve', $next), ['vehicle_id' => $vehicle->id])
        ->assertSessionHasNoErrors();

    expect($next->refresh()->status)->toBe('approved');
});

it('does not allow assigning a vehicle under maintenance', function () {
    $vehicle = Vehicle::factory()->create(['status' => 'maintenance']);
    $booking = Booking::factory()->create();

    $this->actingAs(admin())
        ->patch(route('bookings.approve', $booking), ['vehicle_id' => $vehicle->id])
        ->assertSessionHasErrors('vehicle_id');
});

it('lets the owner cancel a pending request but not an approved one', function () {
    $user = employee();
    $pending = Booking::factory()->create(['user_id' => $user->id]);
    $approved = Booking::factory()->create(['user_id' => $user->id, 'status' => 'approved']);

    $this->actingAs($user)->patch(route('bookings.cancel', $pending));
    $this->actingAs($user)->patch(route('bookings.cancel', $approved));

    expect($pending->refresh()->status)->toBe('cancelled')
        ->and($approved->refresh()->status)->toBe('approved');
});

it('does not let an employee cancel someone else\'s request', function () {
    $booking = Booking::factory()->create();

    $this->actingAs(employee())
        ->patch(route('bookings.cancel', $booking))
        ->assertForbidden();
});

it('only shows employees their own requests', function () {
    $user = employee();
    $other = Booking::factory()->create();

    $this->actingAs($user)->get(route('bookings.show', $other))->assertForbidden();
});

it('lets an admin reject with a reason and mark approved trips completed', function () {
    $admin = admin();
    $toReject = Booking::factory()->create();
    $toComplete = Booking::factory()->create(['status' => 'approved']);

    $this->actingAs($admin)->patch(route('bookings.reject', $toReject), ['admin_remarks' => 'No vehicle available']);
    $this->actingAs($admin)->patch(route('bookings.complete', $toComplete));

    expect($toReject->refresh()->status)->toBe('rejected')
        ->and($toComplete->refresh()->status)->toBe('completed');
});

it('blocks employees from admin-only actions', function (string $method, string $route, bool $needsBooking) {
    $user = employee();
    $booking = Booking::factory()->create(['user_id' => $user->id]);
    $vehicle = Vehicle::factory()->create();

    $params = match (true) {
        str_starts_with($route, 'vehicles.') && $route !== 'vehicles.index' && $route !== 'vehicles.create' && $route !== 'vehicles.store' => $vehicle,
        $needsBooking => $booking,
        default => [],
    };

    $this->actingAs($user)
        ->{$method}(route($route, $params), ['vehicle_id' => $vehicle->id, 'admin_remarks' => 'x'])
        ->assertForbidden();

    expect($booking->refresh()->status)->toBe('pending');
})->with([
    'approve' => ['patch', 'bookings.approve', true],
    'reject' => ['patch', 'bookings.reject', true],
    'complete' => ['patch', 'bookings.complete', true],
    'vehicles index' => ['get', 'vehicles.index', false],
    'vehicles create' => ['get', 'vehicles.create', false],
    'vehicles store' => ['post', 'vehicles.store', false],
    'vehicles edit' => ['get', 'vehicles.edit', false],
    'vehicles update' => ['put', 'vehicles.update', false],
    'vehicles destroy' => ['delete', 'vehicles.destroy', false],
]);

it('lets an admin manage vehicles', function () {
    $admin = admin();

    $this->actingAs($admin)->get(route('vehicles.index'))->assertOk();

    $this->actingAs($admin)->post(route('vehicles.store'), [
        'name' => 'Toyota Hiace',
        'plate_number' => 'ABC-1234',
        'type' => 'Van',
        'capacity' => 15,
        'status' => 'available',
    ])->assertSessionHasNoErrors();

    $vehicle = Vehicle::sole();

    $this->actingAs($admin)->put(route('vehicles.update', $vehicle), [
        'name' => 'Toyota Hiace',
        'plate_number' => 'ABC-1234',
        'capacity' => 14,
        'status' => 'maintenance',
    ])->assertSessionHasNoErrors();

    expect($vehicle->refresh()->status)->toBe('maintenance');

    $this->actingAs($admin)->delete(route('vehicles.destroy', $vehicle));
    expect(Vehicle::count())->toBe(0);
});

it('will not delete a vehicle that has trip records', function () {
    $vehicle = Vehicle::factory()->create();
    Booking::factory()->create(['vehicle_id' => $vehicle->id, 'status' => 'completed']);

    $this->actingAs(admin())->delete(route('vehicles.destroy', $vehicle));

    expect(Vehicle::count())->toBe(1);
});

it('renders the dashboard for both roles', function () {
    $this->actingAs(employee())->get(route('dashboard'))->assertOk();
    $this->actingAs(admin())->get(route('dashboard'))->assertOk();
});
