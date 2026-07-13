<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Foundation\Auth\User as Authenticatable;
use Tymon\JWTAuth\Contracts\JWTSubject;

class User extends Authenticatable implements JWTSubject
{
    use HasFactory;

    protected $fillable = [
        'name',
        'email',
        'password',
        'role',
        'branch_id',
        'is_active',
    ];

    protected $hidden = [
        'password',
    ];

    protected $casts = [
        'is_active' => 'boolean',
    ];

    public const ROLES = [
        'superadmin',
        'admin_hrd',
        'admin_cabang',
        'karyawan',
        'admin_purchasing',
        'staff_purchasing',
    ];

    /**
     * Relasi ke refresh token milik user ini.
     */
    public function refreshTokens()
    {
        return $this->hasMany(RefreshToken::class);
    }

    /**
     * Identifier yang disimpan di dalam JWT (subject / "sub" claim).
     */
    public function getJWTIdentifier()
    {
        return $this->getKey();
    }

    /**
     * Custom claim tambahan di dalam JWT, supaya service lain
     * bisa langsung baca role & branch_id tanpa query balik ke DB.
     */
    public function getJWTCustomClaims()
    {
        return [
            'role' => $this->role,
            'branch_id' => $this->branch_id,
        ];
    }
}
