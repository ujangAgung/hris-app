<?php

namespace App\Http\Controllers;

use App\Models\Item;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Validator;

class ItemController extends Controller
{
    /**
     * Display a listing of the resource.
     */
    public function index(Request $request)
    {
        $query = Item::query();
        $query->with(['vendor']);
        if ($request->filled('search')) {
            $query->where('name', 'like', "%{$request->search}%")
                    ->orWhere('code', 'like', "%{$request->search}%");
        }
        if ($request->filled('is_active')) {
            $query->where('is_active', $request->is_active);
        }
        $items = $query->orderBy('name')->paginate($request->get('per_page', 10));

        return response()->json($items);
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
            'code' => 'required|string|max:50|unique:items,code',
            'name' => 'required|string|max:200',
            'description' => 'nullable',
            'category' => 'required|string|max:100',
            'unit' => 'required|string|max:30',
            'default_vendor_id' => 'required|exists:vendors,id',
            'last_price' => 'nullable|decimal:2',
        ]);

        if ($validator->fails()) {
            return response()->json([
                'message' => 'Validasi gagal',
                'errors' => $validator->errors(),
            ], 422);
        }

        try {
            $item = Item::create([
                'code' => $request->code,
                'name' => $request->name,
                'description' => $request->description,
                'category' => $request->category,
                'unit' => $request->unit,
                'default_vendor_id' => $request->default_vendor_id,
                'last_price' => $request->last_price,
                'is_active' => true,
            ]);

            return response()->json([
                'message' => 'Item berhasil dibuat',
                'item' => $item,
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
        $item = Item::findOrFail($id);

        return response()->json($item);
    }

    /**
     * Show the form for editing the specified resource.
     */
    public function edit(Item $item)
    {
        //
    }

    /**
     * Update the specified resource in storage.
     */
    public function update(Request $request, string $id)
    {
        $item = Item::findOrFail($id);

        if ($item->code === $request['code']) {
            $validator = Validator::make($request->all(), [
                'code' => 'sometimes|string|max:50',
                'name' => 'sometimes|string|max:200',
                'description' => 'nullable',
                'category' => 'sometimes|string|max:100',
                'unit' => 'sometimes|string|max:30',
                'default_vendor_id' => 'sometimes|exists:vendors,id',
                'last_price' => 'sometimes|decimal:2',
            ]);
        } else {
            $validator = Validator::make($request->all(), [
                'code' => 'sometimes|string|max:50|unique:items,code',
                'name' => 'sometimes|string|max:200',
                'description' => 'nullable',
                'category' => 'sometimes|string|max:100',
                'unit' => 'sometimes|string|max:30',
                'default_vendor_id' => 'sometimes|exists:vendors,id',
                'last_price' => 'sometimes|decimal:2',
            ]);
        }


        if ($validator->fails()) {
            return response()->json([
                'message' => 'Validasi gagal',
                'errors' => $validator->errors(),
            ], 422);
        }

        $data = $request->only(['name', 'code', 'description', 'category', 'unit', 'default_vendor_id', 'last_price']);
        try {
            $item->update($data);

            return response()->json([
                'message' => 'Item berhasil diperbarui',
                'item' => $item,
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
        $item = Item::findOrFail($id);
        $item->update(['is_active' => false]);

        return response()->json([
            'message' => 'Item berhasil dinonaktifkan',
            'item' => $item,
        ]);
    }
}
