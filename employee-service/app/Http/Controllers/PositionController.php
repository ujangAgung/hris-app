<?php

namespace App\Http\Controllers;

use App\Models\Position;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Validator;
use Illuminate\Validation\Rule;

class PositionController extends Controller
{
    /**
     * Display a listing of the resource.
     */
    public function index(Request $request)
    {
        $query = Position::query();
        $query->with([
            'branch',
            'parentRecursive',
            'childrenRecursive'
        ]);
        if ($request->filled('search')) {
            $query->where('name', 'like', "%{$request->search}%")
                    ->orWhere('division', 'like', "%{$request->search}%");
        }
        $query->where('is_active', true);
        $branches = $query->orderBy('name')->paginate($request->get('per_page', 10));

        return response()->json($branches);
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
            'name' => 'required|string|max:100',
            'level' => ['required', Rule::in(Position::LEVEL)],
            'division' => 'required|string|max:100',
            'parent_position_id' => 'nullable|exists:positions,id',
            'branch_id' => 'nullable|exists:branches,id',
        ]);

        if ($validator->fails()) {
            return response()->json([
                'message' => 'Validasi gagal',
                'errors' => $validator->errors(),
            ], 422);
        }

        try {
            $position = Position::create([
                'name' => $request->name,
                'level' => $request->level,
                'division' => $request->division,
                'parent_position_id' => $request->parent_position_id,
                'branch_id' => $request->branch_id,
                'is_active' => true,
            ]);

            return response()->json([
                'message' => 'Jabatan berhasil dibuat',
                'position' => $position,
            ], 201);
        } catch (\Throwable $e) {
            return response()->json([
                'message' => 'Terjadi kesalahan',
                'error' => $e->getMessage(),
            ], 500);
        }
    }

    /**
     * Display the specified resource.
     */
    public function show(string $id)
    {
        $position = Position::with(['parentRecursive','childrenRecursive','branch'])->findOrFail($id);

        return response()->json($position);
    }

    /**
     * Show the form for editing the specified resource.
     */
    public function edit(Position $position)
    {
        //
    }

    /**
     * Update the specified resource in storage.
     */
    public function update(Request $request, string $id)
    {
        $position = Position::findOrFail($id);

        $validator = Validator::make($request->all(), [
            'name' => 'sometimes|string|max:100',
            'level' => ['sometimes', Rule::in(Position::LEVEL)],
            'division' => 'sometimes|string|max:100',
            'parent_position_id' => 'nullable|exists:positions,id',
            'branch_id' => 'nullable|exists:branches,id',
        ]);

        if ($validator->fails()) {
            return response()->json([
                'message' => 'Validasi gagal',
                'errors' => $validator->errors(),
            ], 422);
        }

        $data = $request->only(['name', 'level', 'division', 'parent_position_id', 'branch_id']);
        try {
            $position->update($data);

            return response()->json([
                'message' => 'Jabatan berhasil diperbarui',
                'position' => $position,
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
        // validasi jika ada position yang memiliki parent ini
        $exist = Position::where('parent_position_id', $id)->where('is_active', true)->first();
        if(!empty($exist)) {
            return response()->json(['message' => 'Jabatan tidak bisa dihapus karena digunakan oleh Jabatan lain.'], 403);
        }

        $position = Position::findOrFail($id);
        $position->update(['is_active' => false]);

        return response()->json([
            'message' => 'Jabatan berhasil dinonaktifkan',
            'position' => $position,
        ]);
    }
}
