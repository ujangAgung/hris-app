<?php

namespace App\Http\Controllers;

use App\Models\Item;
use App\Models\PurchaseOrder;
use App\Models\PurchaseOrderItem;
use App\Services\HrmServiceClient;
use Illuminate\Database\Query\Builder;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Validator;
use Illuminate\Validation\Rule;

class PurchaseOrderController extends Controller
{
    public function __construct(protected HrmServiceClient $hrmService)
    {

    }
    /**
     * Display a listing of the resource.
     */
    public function index(Request $request)
    {
        $query = PurchaseOrder::query();

        // Scoping otomatis: admin_cabang hanya boleh lihat PO milik cabangnya sendiri.
        $authUser = $request->attributes->get('auth_user');
        if (($authUser['role'] ?? null) === 'admin_cabang' && ! empty($authUser['branch_id'])) {
            $query->where('branch_id', $authUser['branch_id']);
        } elseif ($request->filled('branch_id')) {
            $query->where('branch_id', $request->branch_id);
        }

        if ($request->filled('status')) {
            $query->where('status', $request->status);
        }

        if ($request->filled('vendor_id')) {
            $query->where('vendor_id', $request->vendor_id);
        }

        if ($request->filled('date_from')) {
            $query->whereDate('tanggal_po', '>=', $request->date_from);
        }

        if ($request->filled('date_to')) {
            $query->whereDate('tanggal_po', '<=', $request->date_to);
        }

        $orders = $query->with('vendor')
            ->orderByDesc('id')
            ->paginate($request->get('per_page', 20));

        return response()->json($orders);
    }

    /**
     * Show the form for creating a new resource.
     */
    public function create()
    {
        //
    }

    /**
     * Store a newly created resource in storage.
     */
    public function store(Request $request)
    {
        $authUser = $request->attributes->get('auth_user');
        if (! in_array($authUser['role'] ?? null, ['admin_cabang', 'staff_purchasing', 'superadmin'], true)) {
            return response()->json(['message' => 'Anda tidak memiliki akses untuk membuat PO'], 403);
        }

        $validator = Validator::make($request->all(), [
            'branch_id' => 'required|integer',
            'vendor_id' => [
                'required',
                Rule::exists('vendors', 'id')->where(function (Builder $query) {
                    $query->where('is_active', true);
                }),
            ],
            'tanggal_dibutuhkan' => 'nullable|date|after_or_equal:today',
            'catatan' => 'nullable|string',
            'items' => 'required|array',
            'items.*.item_id' => 'required_with:items|exists:items,id',
            'items.*.quantity' => 'required_with:items|numeric|min:0.01',
            'items.*.unit_price' => 'required_with:items|numeric|min:0',
            'items.*.notes' => 'nullable|string',
        ]);
        if ($validator->fails()) {
            return response()->json([
                'message' => 'Validasi gagal',
                'errors' => $validator->errors(),
            ], 422);
        }

        // admin_cabang dan staff_purchasing cuma boleh membuat PO untuk cabangnya sendiri.
        if ((($authUser['role'] ?? null) === 'admin_cabang' || ($authUser['role'] ?? null) === 'staff_purchasing')
            && (int) $request->branch_id !== (int) ($authUser['branch_id'] ?? 0)) {
            return response()->json(['message' => 'Anda hanya bisa membuat PO untuk cabang anda sendiri'], 403);
        }

        $bearer_token = $request->bearerToken();
        // Validasi cabang ke HRM Service — harus ada & aktif.
        $branch = $this->hrmService->getBranch($bearer_token,(int) $request->branch_id);

        if (!$branch) {
            return response()->json(['message' => 'Cabang tidak ditemukan di HRIS'], 422);
        }

        if (!($branch['is_active'] ?? false)) {
            return response()->json(['message' => 'Cabang sedang nonaktif, tidak bisa membuat PO'], 422);
        }

        $order = DB::transaction(function () use ($request, $authUser, $branch) {
            $poNumber = $this->generatePoNumber((int) $request->branch_id, $branch['code']);

            $order = PurchaseOrder::create([
                'po_number' => $poNumber,
                'branch_id' => $request->branch_id,
                'branch_name' => $branch['name'],
                'branch_code' => $branch['code'],
                'vendor_id' => $request->vendor_id,
                'requested_by' => $authUser['id'],
                'status' => 'draft',
                'tanggal_po' => now()->toDateString(),
                'tanggal_dibutuhkan' => $request->tanggal_dibutuhkan,
                'total_amount' => 0,
                'catatan' => $request->catatan,
            ]);

            if ($request->filled('items')) {
                $this->syncItems($order, $request->items);
                $order->recalculateTotal();
            }

            return $order;
        });

        return response()->json([
            'message' => 'PO berhasil dibuat',
            'purchase_order' => $order->load('items'),
        ], 201);

    }

    /**
     * Display the specified resource.
     */
    public function show(Request $request, string $id)
    {
        $query = PurchaseOrder::with(['items', 'vendor']);

        $authUser = $request->attributes->get('auth_user');
        if (($authUser['role'] ?? null) === 'admin_cabang' && ! empty($authUser['branch_id'])) {
            $query->where('branch_id', $authUser['branch_id']);
        }

        $order = $query->findOrFail($id);

        return response()->json($order);
    }

    /**
     * Show the form for editing the specified resource.
     */
    public function edit(PurchaseOrder $purchaseOrder)
    {
        //
    }

    /**
     * Update the specified resource in storage.
     */
    public function updateItems(Request $request, string $id)
    {
        $order = PurchaseOrder::findOrFail($id);
        $authUser = $request->attributes->get('auth_user');

        if (! $this->canManageDraft($authUser, $order)) {
            return response()->json(['message' => 'Anda tidak memiliki akses untuk mengubah item PO ini'], 403);
        }

        if ($order->status !== 'draft') {
            return response()->json(['message' => 'Item PO hanya bisa diubah saat status masih draft'], 409);
        }

        $validator = Validator::make($request->all(), [
            'items' => 'required|array|min:1',
            'items.*.item_id' => 'required|exists:items,id',
            'items.*.quantity' => 'required|numeric|min:0.01',
            'items.*.unit_price' => 'required|numeric|min:0',
            'items.*.notes' => 'nullable|string',
        ]);

        if ($validator->fails()) {
            return response()->json([
                'message' => 'Validasi gagal',
                'errors' => $validator->errors(),
            ], 422);
        }

        DB::transaction(function () use ($order, $request) {
            $this->syncItems($order, $request->items);
            $order->recalculateTotal();
        });

        return response()->json([
            'message' => 'Item PO berhasil diperbarui',
            'purchase_order' => $order->fresh('items'),
        ]);
    }

    /**
     * Remove the specified resource from storage.
     */
    public function destroy(PurchaseOrder $purchaseOrder)
    {
        //
    }

    public function submit(Request $request, string $id)
    {
        $order = PurchaseOrder::findOrFail($id);
        $authUser = $request->attributes->get('auth_user');

        if (! $this->canManageDraft($authUser, $order)) {
            return response()->json(['message' => 'Anda tidak memiliki akses untuk submit PO ini'], 403);
        }

        if ($order->status !== 'draft') {
            return response()->json(['message' => 'PO hanya bisa disubmit dari status draft'], 409);
        }

        if ($order->items()->count() === 0) {
            return response()->json(['message' => 'PO belum memiliki item, tidak bisa disubmit'], 422);
        }

        $order->update(['status' => 'submitted']);

        return response()->json([
            'message' => 'PO berhasil disubmit',
            'purchase_order' => $order,
        ]);
    }

    public function approve(Request $request, string $id)
    {
        $authUser = $request->attributes->get('auth_user');

        if (! in_array($authUser['role'] ?? null, ['admin_purchasing', 'superadmin'], true)) {
            return response()->json(['message' => 'Hanya admin_purchasing yang bisa approve PO'], 403);
        }

        $order = PurchaseOrder::findOrFail($id);

        if ($order->status !== 'submitted') {
            return response()->json(['message' => 'PO hanya bisa di-approve dari status submitted'], 409);
        }

        $order->update([
            'status' => 'approved',
            'approved_by' => $authUser['id'],
            'approved_at' => now(),
        ]);

        return response()->json([
            'message' => 'PO berhasil di-approve',
            'purchase_order' => $order,
        ]);
    }

    public function reject(Request $request, string $id)
    {
        $authUser = $request->attributes->get('auth_user');

        if (! in_array($authUser['role'] ?? null, ['admin_purchasing', 'superadmin'], true)) {
            return response()->json(['message' => 'Hanya admin_purchasing yang bisa reject PO'], 403);
        }

        $validator = Validator::make($request->all(), [
            'rejection_reason' => 'required|string|min:5',
        ]);

        if ($validator->fails()) {
            return response()->json([
                'message' => 'Validasi gagal',
                'errors' => $validator->errors(),
            ], 422);
        }

        $order = PurchaseOrder::findOrFail($id);

        if ($order->status !== 'submitted') {
            return response()->json(['message' => 'PO hanya bisa di-reject dari status submitted'], 409);
        }

        $order->update([
            'status' => 'rejected',
            'rejection_reason' => $request->rejection_reason,
            'approved_by' => $authUser['id'],
            'approved_at' => now(),
        ]);

        return response()->json([
            'message' => 'PO berhasil di-reject',
            'purchase_order' => $order,
        ]);
    }

    public function receive(Request $request, string $id)
    {
        $order = PurchaseOrder::findOrFail($id);
        $authUser = $request->attributes->get('auth_user');

        $isOwnerBranch = ($authUser['role'] ?? null) === 'admin_cabang'
            && (int) ($authUser['branch_id'] ?? 0) === (int) $order->branch_id;

        if (! $isOwnerBranch && ($authUser['role'] ?? null) !== 'superadmin') {
            return response()->json(['message' => 'Hanya cabang terkait yang bisa mengkonfirmasi penerimaan PO ini'], 403);
        }

        if ($order->status !== 'approved') {
            return response()->json(['message' => 'PO hanya bisa diterima dari status approved'], 409);
        }

        $validator = Validator::make($request->all(), [
            'tanggal_pengiriman' => 'nullable|date',
        ]);

        if ($validator->fails()) {
            return response()->json([
                'message' => 'Validasi gagal',
                'errors' => $validator->errors(),
            ], 422);
        }

        $order->update([
            'status' => 'received',
            'tanggal_pengiriman' => $request->get('tanggal_pengiriman', now()->toDateString()),
        ]);

        $this->updateLastPrice($order->id);

        return response()->json([
            'message' => 'PO berhasil dikonfirmasi diterima',
            'purchase_order' => $order,
        ]);
    }

    public function cancel(Request $request, string $id)
    {
        $order = PurchaseOrder::findOrFail($id);
        $authUser = $request->attributes->get('auth_user');
        $role = $authUser['role'] ?? null;

        if (in_array($order->status, ['received', 'cancelled'], true)) {
            return response()->json(['message' => 'PO dengan status ini tidak bisa dibatalkan'], 409);
        }

        $isOwnerOrBranchAdmin = (int) ($authUser['id'] ?? 0) === (int) $order->requested_by
            || ($role === 'admin_cabang' && (int) ($authUser['branch_id'] ?? 0) === (int) $order->branch_id);

        $isPrivileged = in_array($role, ['superadmin', 'admin_purchasing'], true);

        if (! $isOwnerOrBranchAdmin && ! $isPrivileged) {
            return response()->json(['message' => 'Anda tidak memiliki akses untuk membatalkan PO ini'], 403);
        }

        // Pemilik/admin_cabang hanya boleh cancel sebelum di-approve.
        if ($isOwnerOrBranchAdmin && ! $isPrivileged && $order->status === 'approved') {
            return response()->json(['message' => 'PO yang sudah di-approve hanya bisa dibatalkan oleh admin_purchasing/superadmin'], 403);
        }

        $order->update(['status' => 'cancelled']);

        return response()->json([
            'message' => 'PO berhasil dibatalkan',
            'purchase_order' => $order,
        ]);
    }

    protected function syncItems(PurchaseOrder $order, array $itemsPayload): void
    {
        $order->items()->delete();

        foreach ($itemsPayload as $row) {
            $item = Item::findOrFail($row['item_id']);
            $quantity = $row['quantity'];
            $unitPrice = $row['unit_price'];

            PurchaseOrderItem::create([
                'purchase_order_id' => $order->id,
                'item_id' => $item->id,
                'item_name' => $item->name,
                'quantity' => $quantity,
                'unit' => $item->unit,
                'unit_price' => $unitPrice,
                'subtotal' => round($quantity * $unitPrice, 2),
                'notes' => $row['notes'] ?? null,
            ]);
        }
    }

    protected function updateLastPrice(string $id): void
    {
        $itemsPayload = PurchaseOrderItem::where('purchase_order_id', $id)->get();
        foreach ($itemsPayload as $row) {
            $unitPrice = $row['unit_price'];
            Item::where('id', $row['item_id'])->update(['last_price' => $unitPrice]);
        }
    }

    protected function generatePoNumber(int $branchId, string $branchCode): string
    {
        $year = now()->year;
        $prefix = "PO/{$branchCode}/{$year}/";

        $last = PurchaseOrder::where('branch_id', $branchId)
            ->where('po_number', 'like', $prefix . '%')
            ->lockForUpdate()
            ->orderByDesc('id')
            ->first();

        $nextSequence = $last ? ((int) substr($last->po_number, -4)) + 1 : 1;

        return $prefix . str_pad((string) $nextSequence, 4, '0', STR_PAD_LEFT);
    }

    /**
     * Cek apakah user boleh mengelola PO yang masih draft
     * (pemilik PO sendiri, admin_cabang cabang tsb, atau superadmin).
     */
    protected function canManageDraft(?array $authUser, PurchaseOrder $order): bool
    {
        if (! $authUser) {
            return false;
        }

        // superadmin mah bebas
        if ($authUser['role'] === 'superadmin') {
            return true;
        }

        if ((int) ($authUser['id'] ?? 0) === (int) $order->requested_by) {
            return true;
        }

        // admin_cabang dan staff_purchasing bisa edit buat dan lihat po milik cabangnya sendiri
        if (($authUser['role'] === 'admin_cabang' || $authUser['role'] === 'staff_purchasing') && (int) ($authUser['branch_id'] ?? 0) === (int) $order->branch_id) {
            return true;
        }

        return false;
    }
}
