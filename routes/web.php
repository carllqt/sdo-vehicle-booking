<?php

use App\Http\Controllers\Admin\VehicleController;
use App\Http\Controllers\BookingController;
use App\Http\Controllers\CalendarController;
use App\Http\Controllers\DashboardController;
use App\Http\Controllers\ProfileController;
use App\Http\Controllers\TripRequestController;
use Illuminate\Support\Facades\Route;

// Public (office network): anyone can file a trip request and see the schedule.
Route::get('/', [TripRequestController::class, 'create'])->name('request.create');
Route::post('/request', [TripRequestController::class, 'store'])
    ->middleware('throttle:10,1')->name('request.store');
Route::patch('/request/{reference}/cancel', [TripRequestController::class, 'cancel'])
    ->middleware('throttle:10,1')->name('request.cancel');
Route::get('/calendar/events', CalendarController::class)
    ->middleware('throttle:120,1')->name('calendar.events');

Route::get('/dashboard', DashboardController::class)
    ->middleware(['auth', 'verified'])->name('dashboard');

Route::middleware('auth')->group(function () {
    Route::get('/profile', [ProfileController::class, 'edit'])->name('profile.edit');
    Route::patch('/profile', [ProfileController::class, 'update'])->name('profile.update');
    Route::delete('/profile', [ProfileController::class, 'destroy'])->name('profile.destroy');

    // Trip requests are filed on the public form; this is the management side.
    Route::get('/bookings', [BookingController::class, 'index'])->name('bookings.index');
    Route::get('/bookings/{booking}', [BookingController::class, 'show'])->name('bookings.show');
    Route::patch('/bookings/{booking}/cancel', [BookingController::class, 'cancel'])->name('bookings.cancel');

    Route::middleware('admin')->group(function () {
        Route::patch('/bookings/{booking}/approve', [BookingController::class, 'approve'])->name('bookings.approve');
        Route::patch('/bookings/{booking}/reject', [BookingController::class, 'reject'])->name('bookings.reject');
        Route::patch('/bookings/{booking}/complete', [BookingController::class, 'complete'])->name('bookings.complete');

        Route::resource('vehicles', VehicleController::class)->except('show');
    });
});

require __DIR__.'/auth.php';
