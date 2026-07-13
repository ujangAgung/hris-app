<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\HasMany;

class Vendor extends Model
{
    use HasFactory;

    protected $fillable = [
        'name',
        'code',
        'contact_person',
        'phone',
        'email',
        'address',
        'npwp',
        'payment_term_days',
        'is_active',
    ];

    protected $hidden = ['created_at', 'updated_at'];

    public function purchaseOrder(): HasMany {
        return $this->hasMany(PurchaseOrder::class, 'vendor_id', 'id');
    }

    public function item(): HasMany {
        return $this->hasMany(Item::class, 'default_vendor_id', 'id');
    }
}
