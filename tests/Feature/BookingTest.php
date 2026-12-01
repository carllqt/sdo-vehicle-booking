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

function tripRequest(array $overrides = []): array
{
    $departure = now()->addDays(3)->setTime(8, 0);

    return array_merge([
        'requester_name' => 'Juan Dela Cruz',
        'requester_office' => 'Curriculum Implementation Division',
        'requester_position' => 'Education Program Supervisor',
        'requester_contact' => '09171234567',
        'purpose' => 'School monitoring',
        'destination' => 'Ilagan East District',
        'passenger_count' => 3,
        'departure_at' => $departure->format('Y-m-d\TH:i'),
        'return_at' => $departure->copy()->addHours(6)->format('Y-m-d\TH:i'),
    ], $overrides);
}

it('shows the public request page without logging in', function () {
    $this->get(route('request.create'))
        ->assertOk()
        ->assertInertia(fn ($page) => $page->component('TripRequest')->where('lookup', null));
});

it('lets anyone file a trip request without logging in', function () {
    $response = $this->post(route('request.store'), tripRequest());

    $booking = Booking::sole();
    $response->assertRedirect(route('request.create', ['ref' => $booking->reference, 'submitted' => 1]));

    expect($booking->user_id)->toBeNull()
        ->and($booking->requester_name)->toBe('Juan Dela Cruz')
        ->and($booking->status)->toBe('pending')
        ->and($booking->reference)->toMatch('/^TR-[2-9A-HJ-NP-Z]{6}$/');
});

it('requires the requester name and office', function () {
    $this->post(route('request.store'), tripRequest(['requester_name' => '', 'requester_office' => '']))
        ->assertSessionHasErrors(['requester_name', 'requester_office']);

    expect(Booking::count())->toBe(0);
});

it('rejects a trip whose return is before departure', function () {
    $departure = now()->addDays(3);

    $this->post(route('request.store'), tripRequest([
        'departure_at' => $departure->format('Y-m-d\TH:i'),
        'return_at' => $departure->copy()->subHour()->format('Y-m-d\TH:i'),
    ]))->assertSessionHasErrors('return_at');

    expect(Booking::count())->toBe(0);
});

it('silently drops submissions that fill the honeypot field', function () {
    $this->post(route('request.store'), tripRequest(['website' => 'http://spam.example']))
        ->assertRedirect(route('request.create'));

    expect(Booking::count())->toBe(0);
});

it('looks up a request by its reference code', function () {
    $booking = Booking::factory()->create(['destination' => 'Tumauini']);

    $this->get(route('request.create', ['ref' => strtolower($booking->reference)]))
        ->assertInertia(fn ($page) => $page
            ->where('lookup.reference', $booking->reference)
            ->where('lookup.destination', 'Tumauini')
            ->where('lookup.status', 'pending'));

    $this->get(route('request.create', ['ref' => 'TR-NOPE99']))
        ->assertInertia(fn ($page) => $page->where('lookup.not_found', 'TR-NOPE99'));
});

it('lets the requester cancel a pending request with its reference code', function () {
    $pending = Booking::factory()->create();
    $approved = Booking::factory()->create(['status' => 'approved']);

    $this->patch(route('request.cancel', $pending->reference));
    $this->patch(route('request.cancel', $approved->reference));

    expect($pending->refresh()->status)->toBe('cancelled')
        ->and($approved->refresh()->status)->toBe('approved');
});

it('serves calendar events publicly without requester names', function () {
    $start = now()->addDays(2)->setTime(8, 0);
    Booking::factory()->create(['status' => 'approved', 'departure_at' => $start, 'return_at' => $start->copy()->addHours(8)]);
    Booking::factory()->create(['status' => 'rejected', 'departure_at' => $start, 'return_at' => $start->copy()->addHours(8)]);

    $range = ['start' => now()->toDateString(), 'end' => now()->addDays(30)->toDateString()];

    $public = $this->getJson(route('calendar.events', $range))->assertOk()->json();
    expect($public)->toHaveCount(1)
        ->and($public[0])->not->toHaveKey('requester')
        ->and($public[0])->not->toHaveKey('url');

    $forAdmin = $this->actingAs(admin())->getJson(route('calendar.events', $range))->json();
    expect($forAdmin[0])->toHaveKeys(['requester', 'url']);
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

it('lists trip requests for the admin with busy vehicles flagged on pending rows', function () {
    $vehicle = Vehicle::factory()->create();
    $start = now()->addDays(4)->setTime(8, 0);

    Booking::factory()->create([
        'vehicle_id' => $vehicle->id,
        'status' => 'approved',
        'departure_at' => $start,
        'return_at' => $start->copy()->addHours(8),
        'destination' => 'Cauayan City',
    ]);
    $pending = Booking::factory()->create([
        'departure_at' => $start->copy()->addHours(2),
        'return_at' => $start->copy()->addHours(5),
        'destination' => 'Tumauini',
    ]);

    $this->actingAs(admin())
        ->get(route('bookings.index'))
        ->assertOk()
        ->assertInertia(fn ($page) => $page
            ->component('Bookings/Index')
            ->where('counts.pending', 1)
            ->where('bookings.data.0.id', $pending->id) // pending rows come first
            ->where('bookings.data.0.busy_vehicle_ids', [$vehicle->id])
            ->has('vehicles', 1));
});

it('searches trip requests by destination', function () {
    Booking::factory()->create(['destination' => 'Tumauini']);
    Booking::factory()->create(['destination' => 'Cauayan City']);

    $this->actingAs(admin())
        ->get(route('bookings.index', ['q' => 'tumau']))
        ->assertInertia(fn ($page) => $page->has('bookings.data', 1)->where('bookings.data.0.destination', 'Tumauini'));
});
