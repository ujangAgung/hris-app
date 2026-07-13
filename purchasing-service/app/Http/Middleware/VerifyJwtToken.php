<?php

namespace App\Http\Middleware;

use Closure;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Http;
use Illuminate\Support\Facades\Cache;

class VerifyJwtToken
{
    public function handle(Request $request, Closure $next)
    {
        $token = $request->bearerToken();

        if (!$token) {
            return response()->json(['message' => 'Token tidak ditemukan'], 401);
        }

        // Opsional: cache hasil validasi biar gak hit auth service tiap request
        $cacheKey = 'jwt_user_' . md5($token);

        $user = Cache::remember($cacheKey, 60, function () use ($token) {
            $response = Http::withToken($token)
                ->timeout(10)
                ->get(config('services.auth_service.url') . '/auth/me');
            if ($response->failed()) {
                return null;
            }

            return $response->json();
        });

        if (!$user) {
            Cache::forget($cacheKey);
            return response()->json(['message' => 'Token tidak valid atau sudah expired'], 401);
        }

        // Simpan data user ke request supaya bisa diakses di controller
        $request->attributes->add(['auth_user' => $user]);

        return $next($request);
    }
}
