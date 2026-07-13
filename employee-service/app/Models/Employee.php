<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class Employee extends Model
{
    use HasFactory;

    protected $fillable = [
        'user_id',
        'nama_lengkap',
        'nomor_induk_karyawan',
        'alamat',
        'branch_id',
        'position_id',
        'tanggal_gabung',
        'tanggal_mulai_kontrak',
        'tanggal_akhir_kontrak',
        'status',
    ];

    protected $hidden = ['created_at', 'updated_at'];

    public const STATUS_EMPLOYEE = [
        'aktif',
        'nonaktif',
        'kontrak_berakhir'
    ];

    public function branch(): BelongsTo
    {
        return $this->belongsTo(Branch::class,'branch_id', 'id');
    }

    public function position() : BelongsTo {
        return $this->belongsTo(Position::class,'position_id', 'id');
    }
}
