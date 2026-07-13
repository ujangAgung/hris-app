<?php

namespace App\Http\Controllers\Auth;

use App\Http\Controllers\Controller;
use App\Models\RefreshToken;
use App\Models\User;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Auth;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Facades\Validator;
use Illuminate\Support\Str;
use Tymon\JWTAuth\Exceptions\JWTException;
use Tymon\JWTAuth\Facades\JWTAuth;

class AuthController extends Controller
{
    /**
     * Berapa lama refresh token berlaku (hari).
     */
    protected int $refreshTtlDays = 7;

    /**
     * POST /auth/login
     */
    public function login(Request $request)
    {
        $validator = Validator::make($request->all(), [
            'email' => 'required|email',
            'password' => 'required|string',
        ]);

        if ($validator->fails()) {
            return response()->json([
                'message' => 'Validasi gagal',
                'errors' => $validator->errors(),
            ], 422);
        }

        $credentials = $request->only('email', 'password');

        if (! $accessToken = Auth::guard('api')->attempt($credentials)) {
            return response()->json([
                'message' => 'Email atau password salah',
            ], 401);
        }

        /** @var User $user */
        $user = Auth::guard('api')->user();

        if (! $user->is_active) {
            Auth::guard('api')->logout();

            return response()->json([
                'message' => 'Akun anda nonaktif, silakan hubungi administrator',
            ], 403);
        }

        $refreshTokenPlain = $this->issueRefreshToken($user);

        return response()->json([
            'message' => 'Login berhasil',
            'access_token' => $accessToken,
            'refresh_token' => $refreshTokenPlain,
            'token_type' => 'bearer',
            'expires_in' => Auth::guard('api')->factory()->getTTL() * 60,
            'user' => [
                'id' => $user->id,
                'name' => $user->name,
                'email' => $user->email,
                'role' => $user->role,
                'branch_id' => $user->branch_id,
            ],
        ]);
    }

    /**
     * POST /auth/refresh
     */
    public function refresh(Request $request)
    {
        $validator = Validator::make($request->all(), [
            'refresh_token' => 'required|string',
        ]);

        if ($validator->fails()) {
            return response()->json([
                'message' => 'Validasi gagal',
                'errors' => $validator->errors(),
            ], 422);
        }

        $hashed = hash('sha256', $request->refresh_token);

        $stored = RefreshToken::where('token', $hashed)->first();

        if (! $stored || ! $stored->isValid()) {
            return response()->json([
                'message' => 'Refresh token tidak valid atau sudah kadaluarsa',
            ], 401);
        }

        $user = User::find($stored->user_id);

        if (! $user || ! $user->is_active) {
            return response()->json([
                'message' => 'User tidak ditemukan atau nonaktif',
            ], 403);
        }

        // Rotasi: token lama direvoke, token baru diterbitkan.
        $stored->update(['revoked' => true]);
        $newRefreshTokenPlain = $this->issueRefreshToken($user);

        $newAccessToken = JWTAuth::fromUser($user);

        return response()->json([
            'access_token' => $newAccessToken,
            'refresh_token' => $newRefreshTokenPlain,
            'token_type' => 'bearer',
            'expires_in' => Auth::guard('api')->factory()->getTTL() * 60,
        ]);
    }

    /**
     * POST /auth/logout
     */
    public function logout(Request $request)
    {
        // Invalidate access token (JWT) yang sedang dipakai.
        try {
            JWTAuth::invalidate(JWTAuth::getToken());
        } catch (JWTException $e) {
            // Token access sudah invalid/expired, tetap lanjut proses logout.
        }

        // Revoke refresh token jika dikirim di body.
        if ($request->filled('refresh_token')) {
            $hashed = hash('sha256', $request->refresh_token);
            RefreshToken::where('token', $hashed)->update(['revoked' => true]);
        } else {
            // Jika tidak dikirim, revoke semua refresh token milik user ini.
            $userId = Auth::guard('api')->id();
            RefreshToken::where('user_id', $userId)->update(['revoked' => true]);
        }

        return response()->json([
            'message' => 'Logout berhasil',
        ]);
    }

    /**
     * GET /auth/me
     * Dipanggil service lain untuk validasi token & ambil profil user.
     */
    public function me(Request $request)
    {
        $user = Auth::guard('api')->user();

        return response()->json([
            'id' => $user->id,
            'name' => $user->name,
            'email' => $user->email,
            'role' => $user->role,
            'branch_id' => $user->branch_id,
            'is_active' => $user->is_active,
        ]);
    }

    /**
     * Buat refresh token baru, simpan hash-nya di DB, kembalikan plain text-nya.
     */
    protected function issueRefreshToken(User $user): string
    {
        $plain = Str::random(64);

        RefreshToken::create([
            'user_id' => $user->id,
            'token' => hash('sha256', $plain),
            'revoked' => false,
            'expires_at' => now()->addDays($this->refreshTtlDays),
        ]);

        return $plain;
    }
}
