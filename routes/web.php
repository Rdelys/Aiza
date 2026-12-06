<?php

use App\Http\Controllers\AuthController;
use App\Http\Controllers\FriendController;
use App\Http\Controllers\LocationController;
use App\Http\Controllers\MessageController;
use App\Http\Controllers\PlaceController;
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

    // Messages
    Route::get('/messages', [MessageController::class, 'page'])->name('messages');
    Route::get('/messages/conversations', [MessageController::class, 'conversations'])
        ->name('messages.conversations');
    Route::get('/messages/non-lus', [MessageController::class, 'unread'])->name('messages.unread');
    Route::get('/messages/{friend}', [MessageController::class, 'thread'])
        ->whereNumber('friend')->name('messages.thread');
    Route::post('/messages/{friend}', [MessageController::class, 'send'])
        ->whereNumber('friend')->middleware('throttle:60,1')->name('messages.send');

    // Lieux (recherche via OpenStreetMap)
    Route::get('/lieux/recherche', [PlaceController::class, 'search'])
        ->middleware('throttle:30,1')->name('lieux.recherche');
    Route::get('/lieux/inverse', [PlaceController::class, 'reverse'])
        ->middleware('throttle:30,1')->name('lieux.inverse');
});