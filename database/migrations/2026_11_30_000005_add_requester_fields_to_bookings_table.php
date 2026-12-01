<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;
use Illuminate\Support\Str;

/**
 * Trip requests are filed from a public form on the office network (no login),
 * so the requester is stored on the booking itself instead of only via user_id.
 */
return new class extends Migration
{
    public function up(): void
    {
        Schema::table('bookings', function (Blueprint $table) {
            $table->string('reference', 20)->nullable()->unique()->after('id');
            $table->string('requester_name')->nullable()->after('user_id');
            $table->string('requester_office')->nullable()->after('requester_name');
            $table->string('requester_position')->nullable()->after('requester_office');
            $table->string('requester_contact', 50)->nullable()->after('requester_position');
        });

        Schema::table('bookings', function (Blueprint $table) {
            $table->foreignId('user_id')->nullable()->change();
        });

        // Backfill existing rows from their user accounts.
        DB::table('bookings')->orderBy('id')->each(function ($b) {
            $user = $b->user_id ? DB::table('users')->find($b->user_id) : null;
            DB::table('bookings')->where('id', $b->id)->update([
                'reference' => 'TR-'.Str::upper(Str::random(6)),
                'requester_name' => $user?->name ?? 'Unknown',
                'requester_office' => $user?->office,
                'requester_position' => $user?->position,
            ]);
        });
    }

    public function down(): void
    {
        Schema::table('bookings', function (Blueprint $table) {
            $table->dropUnique(['reference']);
            $table->dropColumn(['reference', 'requester_name', 'requester_office', 'requester_position', 'requester_contact']);
        });
    }
};
