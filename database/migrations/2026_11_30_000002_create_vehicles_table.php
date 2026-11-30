<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('vehicles', function (Blueprint $table) {
            $table->id();
            $table->string('name');                       // e.g. Toyota Hiace
            $table->string('plate_number')->unique();
            $table->string('type')->nullable();           // Van, Pickup, SUV...
            $table->unsignedTinyInteger('capacity')->default(4);
            $table->string('status')->default('available'); // available | maintenance | inactive
            $table->text('notes')->nullable();
            $table->timestamps();
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('vehicles');
    }
};
