<?php

namespace Database\Factories;

use Illuminate\Database\Eloquent\Factories\Factory;

class BookingFactory extends Factory
{
    public function definition(): array
    {
        $departure = now()->addDays(fake()->numberBetween(1, 14))->setTime(8, 0);

        return [
            'user_id' => null,
            'requester_name' => fake()->name(),
            'requester_office' => fake()->randomElement(['Curriculum Implementation Division', 'School Governance and Operations Division', 'Office of the SDS']),
            'requester_position' => fake()->randomElement(['Education Program Supervisor', 'Administrative Officer', 'Teacher III']),
            'purpose' => fake()->randomElement(['School monitoring visit', 'Division meeting', 'Delivery of learning materials']),
            'destination' => fake()->city(),
            'passenger_count' => fake()->numberBetween(1, 6),
            'departure_at' => $departure,
            'return_at' => $departure->copy()->addHours(8),
            'status' => 'pending',
        ];
    }
}
