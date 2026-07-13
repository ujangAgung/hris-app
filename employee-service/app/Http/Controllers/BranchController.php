<?php

namespace App\Http\Controllers;

use App\Models\Branch;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Validator;

class BranchController extends Controller
{
    /**
     * Display a listing of the resource.
     */
    public function index(Request $request)
    {
        $query = Branch::query();
        if ($request->filled('search')) {
            $query->where('name', 'like', "%{$request->search}%")
                    ->orWhere('code', 'like', "%{$request->search}%")
                    ->orWhere('address', 'like', "%{$request->search}%");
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
            'code' => 'required|unique:branches,code',
            'parent_id' => 'nullable|exists:branches,id',
            'address' => 'required',
        ]);

        if ($validator->fails()) {
            return response()->json([
                'message' => 'Validasi gagal',
                'errors' => $validator->errors(),
            ], 422);
        }

        try {
            $branch = Branch::create([
                'name' => $request->name,
                'code' => $request->code,
                'parent_id' => $request->parent_id,
                'address' => $request->address,
                'is_active' => true,
            ]);

            return response()->json([
                'message' => 'Cabang berhasil dibuat',
                'branch' => $branch,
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
        $branch = Branch::with('parent')->findOrFail($id);

        return response()->json($branch);
    }

    /**
     * Show the form for editing the specified resource.
     */
    public function edit(Branch $branch)
    {
        //
    }

    /**
     * Update the specified resource in storage.
     */
    public function update(Request $request, string $id)
    {
        $branch = Branch::findOrFail($id);

        if($branch->code === $request['code']) {
            $validator = Validator::make($request->all(), [
                'name' => 'sometimes|string|max:100',
                'code' => 'sometimes',
                'parent_id' => 'sometimes|exists:branches,id',
                'address' => 'sometimes',
            ]);
        } else {
            $validator = Validator::make($request->all(), [
                'name' => 'sometimes|string|max:100',
                'code' => 'sometimes|unique:branches,code',
                'parent_id' => 'sometimes|exists:branches,id',
                'address' => 'sometimes',
            ]);
        }

        if ($validator->fails()) {
            return response()->json([
                'message' => 'Validasi gagal',
                'errors' => $validator->errors(),
            ], 422);
        }

        $data = $request->only(['name', 'code', 'parent_id', 'address']);
        try {
            $branch->update($data);

            return response()->json([
                'message' => 'Cabang berhasil diperbarui',
                'branch' => $branch,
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
        // validasi jika ada branch yang memiliki parent ini
        $exist = Branch::where('parent_id', $id)->where('is_active', true)->first();
        if(!empty($exist)) {
            return response()->json(['message' => 'Cabang tidak bisa dihapus karena digunakan oleh cabang lain.'], 403);
        }

        $branch = Branch::findOrFail($id);
        $branch->update(['is_active' => false]);

        return response()->json([
            'message' => 'Cabang berhasil dinonaktifkan',
            'branch' => $branch,
        ]);
    }
}
