<?php

namespace Database\Seeders;

use App\Models\User;
use App\Models\Vehicle;
use Illuminate\Database\Console\Seeds\WithoutModelEvents;
use Illuminate\Database\Seeder;

class DatabaseSeeder extends Seeder
{
    use WithoutModelEvents;

    /**
     * Local test data. Both test accounts use the password "password".
     * Change or remove these before going live.
     */
    public function run(): void
    {
        User::factory()->create([
            'name' => 'Motorpool Admin',
            'email' => 'admin@sdoilagan.test',
            'role' => 'admin',
            'office' => 'Administrative Services',
            'position' => 'Administrative Officer',
            'password' => bcrypt('123'),
        ]);

        User::factory()->create([
            'name' => 'Sample Employee',
            'email' => 'employee@sdoilagan.test',
            'role' => 'employee',
            'office' => 'Curriculum Implementation Division',
            'position' => 'Education Program Supervisor',
            'password' => bcrypt('123'),
        ]);

        Vehicle::create(['name' => 'Toyota Hiace', 'plate_number' => 'SAA-1001', 'type' => 'Van', 'capacity' => 15]);
        Vehicle::create(['name' => 'Toyota Innova', 'plate_number' => 'SAA-1002', 'type' => 'SUV', 'capacity' => 7]);
        Vehicle::create(['name' => 'Mitsubishi Strada', 'plate_number' => 'SAA-1003', 'type' => 'Pickup', 'capacity' => 5]);

        $this->call(BookingSeeder::class);
    }
}