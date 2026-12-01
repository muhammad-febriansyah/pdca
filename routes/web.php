<?php

use App\Http\Controllers\DashboardController;
use App\Http\Controllers\DetailController;
use App\Http\Controllers\ImportController;
use App\Http\Controllers\LobController;
use App\Http\Controllers\LobMappingController;
use App\Http\Controllers\LobPerformanceController;
use App\Http\Controllers\SiteSettingController;
use App\Http\Controllers\TrendController;
use App\Http\Controllers\UserController;
use App\Http\Controllers\UserStatusController;
use Illuminate\Support\Facades\Route;

Route::redirect('/', '/login')->name('home');

Route::middleware(['auth', 'verified'])->group(function () {
    Route::get('dashboard', DashboardController::class)->name('dashboard');
    Route::get('lob-performance', LobPerformanceController::class)->name('lob-performance');
    Route::get('trends', TrendController::class)->name('trends');

    Route::get('details', [DetailController::class, 'index'])->name('details.index');
    Route::get('details/export', [DetailController::class, 'export'])->name('details.export');

    Route::get('imports', [ImportController::class, 'index'])->name('imports.index');
    Route::post('imports', [ImportController::class, 'store'])->name('imports.store');

    Route::resource('lob-mappings', LobMappingController::class)->only(['index', 'store', 'update']);
    Route::resource('lobs', LobController::class)->only(['store', 'update', 'destroy']);

    Route::resource('users', UserController::class)->only(['index', 'store', 'update']);
    Route::delete('users/{user}/status', [UserStatusController::class, 'destroy'])->name('users.deactivate');
    Route::post('users/{user}/status', [UserStatusController::class, 'store'])->name('users.activate');

    Route::get('site-settings', [SiteSettingController::class, 'edit'])->name('site-settings.edit');
    Route::put('site-settings', [SiteSettingController::class, 'update'])->name('site-settings.update');
    Route::delete('site-settings', [SiteSettingController::class, 'destroy'])->name('site-settings.reset');
});

require __DIR__.'/settings.php';
