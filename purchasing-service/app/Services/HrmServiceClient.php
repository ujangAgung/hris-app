<?php

namespace App\Services;

use Illuminate\Support\Facades\Cache;
use Illuminate\Support\Facades\Http;

class HrmServiceClient
{
    /**
     * Ambil data cabang dari HRM Service (endpoint publik GET /branches/{id}).
     * Dipakai untuk:
     * - validasi cabang ada & aktif saat PO dibuat
     * - snapshot branch_name & branch_code ke tabel purchase_orders
     *
     * @return array|null
     */
    public function getBranch(string $token,int $branchId)
    {
        $cacheKey = "hrm_branch_{$branchId}";

        return Cache::remember($cacheKey, 60, function () use ($token, $branchId) {
            $baseUrl = rtrim(config('services.hrm_service.url'), '/');
            try {
                $response = Http::withToken($token)
                            ->acceptJson()
                            ->timeout(10)
                            ->get("{$baseUrl}/branches/{$branchId}");
            } catch (\Throwable $e) {
                report($e);

                return null;
            }

            if ($response->failed()) {
                return null;
            }

            return $response->json();
        });
    }
}
