<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class Branch extends Model
{
    use HasFactory;

    protected $fillable = [
        'name',
        'code',
        'parent_id',
        'address',
        'is_active',
    ];

    protected $hidden = ['created_at', 'updated_at'];

    public function parent() : BelongsTo {
        return $this->belongsTo(Branch::class, 'parent_id', 'id');
    }

    public function position() : BelongsTo {
        return $this->belongsTo(Position::class, 'branch_id', 'id');
    }
}
