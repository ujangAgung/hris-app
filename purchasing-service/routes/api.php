<?php

use App\Http\Controllers\ItemController;
use App\Http\Controllers\PurchaseOrderController;
use App\Http\Controllers\VendorController;
use Illuminate\Support\Facades\Route;

Route::middleware('jwt.verify')->group(function () {
    Route::prefix('vendors')->group(function () {
        Route::controller(VendorController::class)->group(function () {
            Route::get('/{id}/purchase-history', 'purchaseHistory');
        });
    });

    Route::prefix('purchase-orders')->group(function () {
        Route::controller(PurchaseOrderController::class)->group(function () {
            Route::get('/', 'index');
            Route::get('/{id}', 'show');
            Route::post('/', 'store');
            Route::put('/{id}/items', 'updateItems');
            Route::patch('/{id}/submit', 'submit');
            Route::patch('/{id}/approve', 'approve');
            Route::patch('/{id}/reject', 'reject');
            Route::patch('/{id}/receive', 'receive');
            Route::patch('/{id}/cancel', 'cancel');
        });
    });

    Route::apiResources([
        'vendors' => VendorController::class,
        'items' => ItemController::class
    ]);
});
