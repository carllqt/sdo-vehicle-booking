<?php

namespace Database\Seeders;

use App\Models\Booking;
use App\Models\User;
use App\Models\Vehicle;
use Carbon\CarbonImmutable;
use Illuminate\Database\Seeder;
use RuntimeException;

/**
 * Sample trip requests: 10 for each status (pending, approved, rejected, cancelled, completed).
 * Approved and completed trips get a vehicle with no overlapping trip on that vehicle.
 *
 *   php artisan db:seed --class=BookingSeeder
 */
class BookingSeeder extends Seeder
{
    private const PER_STATUS = 10;

    private array $names = [
        'Maria Santos', 'Jose Reyes', 'Ana Dela Cruz', 'Mark Anthony Garcia', 'Kristine Mendoza',
        'Ramon Villanueva', 'Liza Bautista', 'Joel Aquino', 'Rowena Castillo', 'Edgar Ramos',
        'Jennifer Pascual', 'Arnel Domingo', 'Marites Gonzales', 'Rodel Navarro', 'Cecilia Tolentino',
    ];

    private array $offices = [
        'Office of the Schools Division Superintendent' => ['Schools Division Superintendent', 'Assistant Schools Division Superintendent'],
        'Curriculum Implementation Division' => ['Education Program Supervisor', 'Public Schools District Supervisor'],
        'School Governance and Operations Division' => ['Senior Education Program Specialist', 'Education Program Specialist II'],
        'Administrative Services' => ['Administrative Officer IV', 'Administrative Assistant III'],
        'Finance Section' => ['Accountant III', 'Budget Officer'],
        'ICT Unit' => ['Information Technology Officer I'],
        'Supply Section' => ['Supply Officer'],
    ];

    private array $trips = [
        ['School monitoring visit', 'Ilagan West Central School'],
        ['School monitoring visit', 'Ilagan East National High School'],
        ['Instructional supervision', 'San Antonio Elementary School, Ilagan'],
        ['Delivery of learning materials', 'Baligatan Elementary School'],
        ['Delivery of learning materials', 'Fugu Norte Elementary School'],
        ['Regional meeting', 'DepEd Regional Office II, Tuguegarao City'],
        ['Division-wide training', 'Isabela State University, Echague'],
        ['Validation of school records', 'Cabagan National High School'],
        ['Inspection of school building project', 'Tumauini National High School'],
        ['Brigada Eskwela monitoring', 'Naguilian Central School'],
        ['Coordination meeting with LGU', 'Provincial Capitol, Ilagan City'],
        ['Delivery of computer units', 'San Mariano National High School'],
        ['District meeting', 'Gamu Central School'],
        ['Audit of school MOOE', 'Benito Soliven National High School'],
        ['Athletic meet coordination', 'Cauayan City Sports Complex'],
        ['Seminar on records management', 'Santiago City Division Office'],
    ];

    private array $rejectReasons = [
        'No vehicle available on this schedule',
        'Insufficient details, please refile',
        'Trip not covered by official business',
        'Please coordinate with your district for shared transport',
        'Schedule conflicts with a division-wide activity',
    ];

    /** vehicle_id => list of [start, end] already taken */
    private array $taken = [];

    public function run(): void
    {
        $vehicles = Vehicle::where('status', 'available')->get();
        $admin = User::where('role', 'admin')->first();

        if ($vehicles->isEmpty() || ! $admin) {
            throw new RuntimeException('Seed vehicles and an admin user first (php artisan db:seed).');
        }

        // Respect trips that already hold a vehicle.
        Booking::whereIn('status', ['approved', 'completed'])->whereNotNull('vehicle_id')->get()
            ->each(fn (Booking $b) => $this->taken[$b->vehicle_id][] = [
                CarbonImmutable::parse($b->departure_at), CarbonImmutable::parse($b->return_at),
            ]);

        $today = CarbonImmutable::today();

        foreach (['completed', 'approved', 'pending', 'rejected', 'cancelled'] as $status) {
            for ($i = 0; $i < self::PER_STATUS; $i++) {
                // Past trips for completed; upcoming for approved/pending; a mix for the rest.
                $dayOffset = match ($status) {
                    'completed' => -random_int(2, 45),
                    'approved', 'pending' => random_int(1, 35),
                    default => random_int(-20, 30),
                };

                $this->createTrip($status, $today->addDays($dayOffset), $vehicles, $admin);
            }
        }
    }

    private function createTrip(string $status, CarbonImmutable $day, $vehicles, User $admin): void
    {
        // Official trips on weekdays only.
        while ($day->isWeekend()) {
            $day = $day->addDay();
        }

        $departure = $day->setTime(random_int(6, 9), [0, 30][random_int(0, 1)]);
        $return = random_int(1, 6) === 1
            ? $departure->addDay()->setTime(17, 0)             // overnight trip
            : $departure->setTime(random_int(15, 18), 0);

        $vehicleId = null;
        if (in_array($status, ['approved', 'completed'], true)) {
            $vehicleId = $this->freeVehicle($vehicles, $departure, $return);
            if (! $vehicleId) {
                // Every vehicle busy then: try the next weekday instead.
                $this->createTrip($status, $day->addDay(), $vehicles, $admin);

                return;
            }
            $this->taken[$vehicleId][] = [$departure, $return];
        }

        $office = array_rand($this->offices);
        [$purpose, $destination] = $this->trips[array_rand($this->trips)];
        $passengers = random_int(1, 6);

        // Filed 2-10 days before the trip, but never in the future.
        $filed = $departure->subDays(random_int(2, 10))->setTime(random_int(8, 16), random_int(0, 59));
        if ($filed->isFuture()) {
            $filed = CarbonImmutable::now()->subHours(random_int(1, 48));
        }
        $reviewed = $filed->addHours(random_int(2, 30));
        if ($reviewed->isFuture()) {
            $reviewed = CarbonImmutable::now()->subMinutes(random_int(5, 60));
        }

        $names = collect($this->names)->shuffle();

        $booking = new Booking([
            // Set explicitly: DatabaseSeeder runs without model events, so the creating hook won't fire.
            'reference' => Booking::newReference(),
            'requester_name' => $names->first(),
            'requester_office' => $office,
            'requester_position' => $this->offices[$office][array_rand($this->offices[$office])],
            'requester_contact' => '09'.random_int(15, 99).random_int(1000000, 9999999),
            'purpose' => $purpose,
            'destination' => $destination,
            'passenger_count' => $passengers,
            'passengers' => $passengers > 1 ? $names->skip(1)->take($passengers - 1)->implode("\n") : null,
            'departure_at' => $departure,
            'return_at' => $return,
            'status' => $status,
            'vehicle_id' => $vehicleId,
            'admin_remarks' => match ($status) {
                'rejected' => $this->rejectReasons[array_rand($this->rejectReasons)],
                'approved' => random_int(0, 1) ? 'Please be at the motorpool 30 minutes before departure.' : null,
                default => null,
            },
            'approved_by' => in_array($status, ['approved', 'completed', 'rejected'], true) ? $admin->id : null,
            'approved_at' => in_array($status, ['approved', 'completed', 'rejected'], true) ? $reviewed : null,
        ]);

        $booking->created_at = $filed;
        $booking->updated_at = match ($status) {
            'completed' => $return->addHours(random_int(1, 20)),
            'pending' => $filed,
            default => $reviewed,
        };
        $booking->save();
    }

    private function freeVehicle($vehicles, CarbonImmutable $from, CarbonImmutable $to): ?int
    {
        foreach ($vehicles->shuffle() as $vehicle) {
            $clash = collect($this->taken[$vehicle->id] ?? [])
                ->contains(fn ($slot) => $slot[0]->lt($to) && $slot[1]->gt($from));
            if (! $clash) {
                return $vehicle->id;
            }
        }

        return null;
    }
}
