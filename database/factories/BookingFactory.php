<?php

namespace Database\Factories;

use App\Models\User;
use Illuminate\Database\Eloquent\Factories\Factory;

class BookingFactory extends Factory
{
    public function definition(): array
    {
        $departure = now()->addDays(fake()->numberBetween(1, 14))->setTime(8, 0);

        return [
            'user_id' => User::factory(),
            'purpose' => fake()->randomElement(['School monitoring visit', 'Division meeting', 'Delivery of learning materials']),
            'destination' => fake()->city(),
            'passenger_count' => fake()->numberBetween(1, 6),
            'departure_at' => $departure,
            'return_at' => $departure->copy()->addHours(8),
            'status' => 'pending',
        ];
    }
}
