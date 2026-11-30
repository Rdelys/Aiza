<?php

use App\Http\Controllers\AuthController;
use App\Http\Controllers\FriendController;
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

    // Position
    Route::post('/partage', [LocationController::class, 'share'])->name('position.partage');
    Route::post('/position', [LocationController::class, 'update'])->name('position.update');

    // Amis
    Route::get('/amis', [FriendController::class, 'index'])->name('amis.index');
    Route::get('/amis/positions', [FriendController::class, 'positions'])->name('amis.positions');
    Route::get('/amis/recherche', [FriendController::class, 'search'])
        ->middleware('throttle:40,1')->name('amis.recherche');
    Route::post('/amis/demande', [FriendController::class, 'send'])
        ->middleware('throttle:20,1')->name('amis.demande');

    // Partage de position ami par ami
    Route::post('/amis/partage-tous', [FriendController::class, 'shareAll'])->name('amis.partage.tous');
    Route::post('/amis/{friendship}/partage', [FriendController::class, 'toggleShare'])->name('amis.partage');

    Route::post('/amis/{friendship}/accepter', [FriendController::class, 'accept'])->name('amis.accepter');
    Route::post('/amis/{friendship}/supprimer', [FriendController::class, 'remove'])->name('amis.supprimer');
});