<?php

use App\Http\Controllers\AuthController;
use App\Http\Controllers\LocationController;
use App\Http\Controllers\ProfileController;
use Illuminate\Support\Facades\Route;

Route::view('/', 'home')->name('home');

Route::middleware('guest')->group(function () {
    Route::post('/inscription', [AuthController::class, 'register'])
        ->middleware('throttle:10,1')->name('inscription');

    Route::post('/connexion', [AuthController::class, 'login'])
        ->middleware('throttle:10,1')->name('connexion');

    Route::post('/otp/verifier', [AuthController::class, 'verifyOtp'])
        ->middleware('throttle:10,1')->name('otp.verifier');

    Route::post('/otp/renvoyer', [AuthController::class, 'resendOtp'])
        ->middleware('throttle:10,1')->name('otp.renvoyer');
});

Route::middleware('auth')->group(function () {
    Route::post('/deconnexion', [AuthController::class, 'logout'])->name('deconnexion');
    Route::patch('/profil', [ProfileController::class, 'update'])->name('profil.update');
    Route::post('/partage', [LocationController::class, 'share'])->name('position.partage');
    Route::post('/position', [LocationController::class, 'update'])->name('position.update');
});