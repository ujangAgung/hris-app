<?php

namespace App\Http\Controllers;

use App\Models\Vendor;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Validator;

class VendorController extends Controller
{
    /**
     * Display a listing of the resource.
     */
    public function index(Request $request)
    {
        $query = Vendor::query();
        if ($request->filled('search')) {
            $query->where('name', 'like', "%{$request->search}%")
                    ->orWhere('code', 'like', "%{$request->search}%");
        }
        if ($request->filled('is_active')) {
            $query->where('is_active', $request->is_active);
        }
        $vendors = $query->orderBy('name')->paginate($request->get('per_page', 10));

        return response()->json($vendors);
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
        $validator = Validator::make($request->all(), [
            'name' => 'required|string|max:150',
            'code' => 'required|max:30|unique:vendors,code',
            'contact_person' => 'required|string|max:100',
            'phone' => 'required|max:30',
            'email' => 'nullable|email|max:150',
            'address' => 'required',
            'npwp' => 'nullable|max:30',
            'payment_term_days' => 'required',
        ]);

        if ($validator->fails()) {
            return response()->json([
                'message' => 'Validasi gagal',
                'errors' => $validator->errors(),
            ], 422);
        }

        try {
            $vendor = Vendor::create([
                'name' => $request->name,
                'code' => $request->code,
                'contact_person' => $request->contact_person,
                'phone' => $request->phone,
                'email' => $request->email,
                'address' => $request->address,
                'npwp' => $request->npwp,
                'payment_term_days' => $request->payment_term_days,
                'is_active' => true,
            ]);

            return response()->json([
                'message' => 'Vendor berhasil dibuat',
                'vendor' => $vendor,
            ], 201);
        } catch (\Exception $e) {
            return response()->json([
                'message' => 'Terjadi kesalahan yang tidak terduga ' . $e,
            ], 500);
        }
    }

    /**
     * Display the specified resource.
     */
    public function show(string $id)
    {
        $vendor = Vendor::findOrFail($id);

        return response()->json($vendor);
    }

    /**
     * Show the form for editing the specified resource.
     */
    public function edit(Vendor $vendor)
    {
        //
    }

    /**
     * Update the specified resource in storage.
     */
    public function update(Request $request, string $id)
    {
        $vendor = Vendor::findOrFail($id);

        $validator = Validator::make($request->all(), [
            'name' => 'somtimes|string|max:150',
            'code' => 'somtimes|max:30|unique:vendors,code',
            'contact_person' => 'somtimes|string|max:100',
            'phone' => 'somtimes|max:30',
            'email' => 'nullable|email|max:150',
            'address' => 'somtimes',
            'npwp' => 'nullable|max:30',
            'payment_term_days' => 'somtimes',
        ]);

        if ($validator->fails()) {
            return response()->json([
                'message' => 'Validasi gagal',
                'errors' => $validator->errors(),
            ], 422);
        }

        $data = $request->only(['name', 'code', 'contact_person', 'phone', 'email', 'address', 'npwp', 'payment_term_days']);
        try {
            $vendor->update($data);

            return response()->json([
                'message' => 'Vendor berhasil diperbarui',
                'vendor' => $vendor,
            ]);
        } catch (\Exception $e) {
            return response()->json([
                'message' => 'Terjadi kesalahan yang tidak terduga ' . $e,
            ], 500);
        }
    }

    /**
     * Remove the specified resource from storage.
     */
    public function destroy(string $id)
    {
        $vendor = Vendor::findOrFail($id);
        $vendor->update(['is_active' => false]);

        return response()->json([
            'message' => 'Vendor berhasil dinonaktifkan',
            'vendor' => $vendor,
        ]);
    }

    public function purchaseHistory(string $id)
    {
        $vendor = Vendor::with(['purchaseOrder'])->findOrFail($id);

        return response()->json($vendor);
    }
}
