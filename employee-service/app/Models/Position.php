<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;

class Position extends Model
{
    use HasFactory;

    protected $fillable = [
        'name',
        'level',
        'division',
        'parent_position_id',
        'branch_id',
        'is_active',
    ];

    protected $hidden = ['created_at', 'updated_at'];

    public const LEVEL = [1,2,3,4];

    public function parent(): BelongsTo {
        return $this->belongsTo(Position::class, 'parent_position_id', 'id');
    }

    public function parentRecursive()
    {
        return $this->parent()->with('parentRecursive');
    }

    public function children(): HasMany {
        return $this->hasMany(Position::class, 'parent_position_id', 'id');
    }

    public function childrenRecursive()
    {
        return $this->children()->with('childrenRecursive');
    }

    public function branch(): BelongsTo {
        return $this->belongsTo(Branch::class, 'branch_id', 'id');
    }

    public function employees(): HasMany {
        return $this->hasMany(Employee::class, 'position_id', 'id');
    }
}
