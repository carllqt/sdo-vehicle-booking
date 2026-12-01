<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Builder;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class Booking extends Model
{
    use HasFactory;

    public const STATUSES = ['pending', 'approved', 'rejected', 'cancelled', 'completed'];

    protected $fillable = [
        'reference', 'user_id', 'requester_name', 'requester_office', 'requester_position', 'requester_contact',
        'vehicle_id', 'purpose', 'destination',
        'passenger_count', 'passengers', 'departure_at', 'return_at',
        'status', 'admin_remarks', 'approved_by', 'approved_at',
    ];

    protected function casts(): array
    {
        return [
            'departure_at' => 'datetime:Y-m-d H:i',
            'return_at' => 'datetime:Y-m-d H:i',
            'approved_at' => 'datetime:Y-m-d H:i',
        ];
    }

    protected static function booted(): void
    {
        static::creating(function (Booking $booking) {
            $booking->reference ??= static::newReference();
        });
    }

    /** Short code employees use to look up their request, e.g. TR-7K2QXM. */
    public static function newReference(): string
    {
        // No 0/O/1/I so codes are easy to read aloud and type.
        $alphabet = '23456789ABCDEFGHJKLMNPQRSTUVWXYZ';

        do {
            $code = 'TR-';
            for ($i = 0; $i < 6; $i++) {
                $code .= $alphabet[random_int(0, strlen($alphabet) - 1)];
            }
        } while (static::where('reference', $code)->exists());

        return $code;
    }

    public function user(): BelongsTo
    {
        return $this->belongsTo(User::class);
    }

    public function vehicle(): BelongsTo
    {
        return $this->belongsTo(Vehicle::class);
    }

    public function approver(): BelongsTo
    {
        return $this->belongsTo(User::class, 'approved_by');
    }

    /**
     * Approved trips whose time window overlaps [$from, $to).
     */
    public function scopeOverlapping(Builder $query, $from, $to): Builder
    {
        return $query->where('status', 'approved')
            ->where('departure_at', '<', $to)
            ->where('return_at', '>', $from);
    }
}
