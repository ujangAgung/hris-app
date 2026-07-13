<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;

class PurchaseOrder extends Model
{
    use HasFactory;

    protected $fillable = [
        'po_number',
        'branch_id',
        'branch_name',
        'branch_code',
        'vendor_id',
        'requested_by',
        'status',
        'tanggal_po',
        'tanggal_dibutuhkan',
        'tanggal_pengiriman',
        'total_amount',
        'catatan',
        'rejection_reason',
        'approved_by',
        'approved_at',
    ];

    protected $casts = [
        'tanggal_po' => 'date',
        'tanggal_dibutuhkan' => 'date',
        'tanggal_pengiriman' => 'date',
        'approved_at' => 'datetime',
        'total_amount' => 'decimal:2',
    ];

    protected $hidden = ['created_at', 'updated_at'];

    public const STATUS_PO = [
        'draft',
        'submitted',
        'approved',
        'rejected',
        'received',
        'cancelled'
    ];

    public function vendor(): BelongsTo
    {
        return $this->belongsTo(Vendor::class);
    }

    public function items(): HasMany
    {
        return $this->hasMany(PurchaseOrderItem::class);
    }

    public function recalculateTotal(): void
    {
        $this->total_amount = $this->items()->sum('subtotal');
        $this->save();
    }
}
