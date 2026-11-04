<?php

use App\Http\Controllers\ProofController;
use App\Http\Controllers\YearbookLayoutController;
use Illuminate\Support\Facades\Route;

Route::get('/', [YearbookLayoutController::class, 'publicIndex'])->name('home');

Route::get('yearbooks', [YearbookLayoutController::class, 'publicIndex'])->name('public-yearbooks.index');
Route::get('yearbooks/{layout}/file', [YearbookLayoutController::class, 'publicFile'])->name('public-yearbooks.file');
Route::post('yearbooks/{layout}/notes', [YearbookLayoutController::class, 'storeNote'])
    ->middleware('throttle:10,1')
    ->name('public-yearbooks.notes.store');
Route::patch('yearbooks/{layout}/status', [YearbookLayoutController::class, 'updatePublicStatus'])
    ->middleware('throttle:10,1')
    ->name('public-yearbooks.status.update');

Route::middleware(['auth'])->group(function () {
    Route::get('dashboard', [YearbookLayoutController::class, 'index'])->name('dashboard');
    Route::get('yearbook-layouts', [YearbookLayoutController::class, 'index'])->name('layouts.index');
    Route::post('yearbook-layouts', [YearbookLayoutController::class, 'store'])->name('layouts.store');
    Route::get('yearbook-layouts/{layout}/file', [YearbookLayoutController::class, 'file'])->name('layouts.file');
    Route::post('yearbook-layouts/{layout}/revisions', [YearbookLayoutController::class, 'storeRevision'])->name('layouts.revisions.store');
    Route::get('yearbook-layouts/{layout}/revisions/{revision}/file', [YearbookLayoutController::class, 'revisionFile'])->name('layouts.revisions.file');
    Route::delete('yearbook-layouts/{layout}', [YearbookLayoutController::class, 'destroy'])->name('layouts.destroy');
    Route::patch('yearbook-layouts/{layout}/publication', [YearbookLayoutController::class, 'updatePublication'])->name('layouts.publication.update');

    Route::get('proofs', [ProofController::class, 'index'])->name('proofs.index');
    Route::post('proofs', [ProofController::class, 'store'])->name('proofs.store');
    Route::get('proofs/{proof}/file', [ProofController::class, 'file'])->name('proofs.file');
});

require __DIR__.'/settings.php';
