<?php

use App\Http\Controllers\BranchController;
use App\Http\Controllers\EmployeeController;
use App\Http\Controllers\PositionController;
use Illuminate\Support\Facades\Route;

Route::middleware('jwt.verify')->group(function () {
    Route::prefix('employees')->group(function () {
        Route::controller(EmployeeController::class)->group(function () {
            Route::get('/contract-almost-up', 'contractAlmostUp');
            Route::patch('/{id}/activate', 'activate');
            Route::patch('/{id}/end-contract', 'setKontrakBerakhir');
            Route::get('/{id}/org-tree', 'orgTree');
        });
    });

    Route::apiResources([
        'employees' => EmployeeController::class,
        'branches' => BranchController::class,
        'positions' => PositionController::class
    ]);
});
