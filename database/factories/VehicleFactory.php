<?php

namespace Database\Factories;

use Illuminate\Database\Eloquent\Factories\Factory;

class VehicleFactory extends Factory
{
    public function definition(): array
    {
        return [
            'name' => fake()->randomElement(['Toyota Hiace', 'Toyota Innova', 'Mitsubishi Strada', 'Nissan Urvan']),
            'plate_number' => strtoupper(fake()->unique()->bothify('???-####')),
            'type' => fake()->randomElement(['Van', 'SUV', 'Pickup']),
            'capacity' => fake()->numberBetween(4, 15),
            'status' => 'available',
        ];
    }
}
