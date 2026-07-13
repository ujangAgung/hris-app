<?php

namespace App\Http\Controllers;

use App\Models\User;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Facades\Validator;
use Illuminate\Validation\Rule;

class UserController extends Controller
{
    /**
     * GET /users
     * Lihat daftar user (superadmin only, diatur via middleware role).
     */
    public function index(Request $request)
    {
        $query = User::query();
        // $query->where('is_active', true);
        $query->select('id','name','email','role', 'branch_id', 'is_active');

        if ($request->filled('role')) {
            $query->where('role', $request->role);
        }

        if ($request->filled('branch_id')) {
            $query->where('branch_id', $request->branch_id);
        }

        if ($request->filled('search')) {
            $search = $request->search;
            $query->where(function ($q) use ($search) {
                $q->where('name', 'like', "%{$search}%")
                  ->orWhere('email', 'like', "%{$search}%");
            });
        }

        $users = $query->orderBy('name')->paginate($request->get('per_page', 15));

        return response()->json($users);
    }

    /**
     * GET /users/{id}
     */
    public function show(string $id)
    {
        $user = User::findOrFail($id);

        return response()->json($user);
    }

    /**
     * POST /users
     * Tambah user baru (superadmin only).
     */
    public function store(Request $request)
    {
        $validator = Validator::make($request->all(), [
            'name' => 'required|string|max:150',
            'email' => 'required|email|max:150|unique:users,email',
            'password' => 'required|string|min:8',
            'role' => ['required', Rule::in(User::ROLES)],
            'branch_id' => 'nullable|integer',
            'is_active' => 'boolean',
        ]);

        if ($validator->fails()) {
            return response()->json([
                'message' => 'Validasi gagal',
                'errors' => $validator->errors(),
            ], 422);
        }

        try {
            $user = User::create([
                'name' => $request->name,
                'email' => $request->email,
                'password' => Hash::make($request->password),
                'role' => $request->role,
                'branch_id' => $request->branch_id,
                'is_active' => $request->get('is_active', true),
            ]);

            return response()->json([
                'message' => 'User berhasil dibuat',
                'user' => $user,
            ], 201);
        } catch (\Exception $e) {
            return response()->json([
                'message' => 'Terjadi kesalahan yang tidak terduga',
            ], 500);
        }

    }

    /**
     * PUT/PATCH /users/{id}
     * Update role & branch_id (juga field lain jika diperlukan).
     */
    public function update(Request $request, string $id)
    {
        $user = User::findOrFail($id);

        $validator = Validator::make($request->all(), [
            'name' => 'sometimes|string|max:150',
            'email' => ['sometimes', 'email', 'max:150', Rule::unique('users', 'email')->ignore($user->id)],
            'password' => 'sometimes|string|min:8',
            'role' => ['sometimes', Rule::in(User::ROLES)],
            'branch_id' => 'sometimes|nullable|integer',
        ]);

        if ($validator->fails()) {
            return response()->json([
                'message' => 'Validasi gagal',
                'errors' => $validator->errors(),
            ], 422);
        }

        $data = $request->only(['name', 'email', 'role', 'branch_id']);

        if ($request->filled('password')) {
            $data['password'] = Hash::make($request->password);
        }

        $user->update($data);

        return response()->json([
            'message' => 'User berhasil diperbarui',
            'user' => $user,
        ]);
    }

    /**
     * PATCH /users/{id}/deactivate
     * Nonaktifkan user (superadmin only).
     */
    public function deactivate(string $id)
    {
        $user = User::findOrFail($id);
        $user->update(['is_active' => false]);

        // Revoke semua refresh token milik user yang dinonaktifkan.
        $user->refreshTokens()->update(['revoked' => true]);

        return response()->json([
            'message' => 'User berhasil dinonaktifkan',
            'user' => $user,
        ]);
    }

    /**
     * PATCH /users/{id}/activate
     * Aktifkan kembali user (opsional, melengkapi fitur deactivate).
     */
    public function activate(string $id)
    {
        $user = User::findOrFail($id);
        $user->update(['is_active' => true]);

        return response()->json([
            'message' => 'User berhasil diaktifkan',
            'user' => $user,
        ]);
    }
}
