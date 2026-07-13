<?php

namespace App\Http\Controllers;

use App\Models\Employee;
use Carbon\Carbon;
use Illuminate\Database\Query\Builder;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Validator;
use Illuminate\Validation\Rule;

class EmployeeController extends Controller
{
    /**
     * Display a listing of the resource.
     */
    public function index(Request $request)
    {
        $query = Employee::query();
        $query->with([
            'branch',
            'position'
        ]);

        if ($request->filled('branch_id')) {
            $query->where('branch_id', $request->branch_id);
        }
        if ($request->filled('status')) {
            $query->where('status', $request->status);
        }
        if ($request->filled('search')) {
            $query->where('nama_lengkap', 'like', "%{$request->search}%")
                    ->orWhere('nomor_induk_karyawan', 'like', "%{$request->search}%");

            $query->whereHas('position', function ($q) use ($request) {
                $q->where('division', 'like', "%{$request->search}%")
                    ->orWhere('name', 'like', "%{$request->search}%");
            });

            $query->whereHas('branch', function ($q) use ($request) {
                $q->where('name', 'like', "%{$request->search}%");
            });
        }

        $employees = $query->orderBy('nama_lengkap')->paginate($request->get('per_page', 10));

        return response()->json($employees);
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
            'nama_lengkap' => 'required|string|max:150',
            'alamat' => 'required',
            'branch_id' => [
                'required',
                Rule::exists('branches', 'id')->where(function (Builder $query) {
                    $query->where('is_active', true);
                }),
            ],
            'position_id' => [
                'required',
                Rule::exists('positions', 'id')->where(function (Builder $query) {
                    $query->where('is_active', true);
                }),
            ],
            'tanggal_gabung' => 'required|date',
            'tanggal_mulai_kontrak' => 'required|date',
            'tanggal_akhir_kontrak' => 'nullable|date',
            'status' => ['required', Rule::in(Employee::STATUS_EMPLOYEE)],
        ]);

        if ($validator->fails()) {
            return response()->json([
                'message' => 'Validasi gagal',
                'errors' => $validator->errors(),
            ], 422);
        }

        $user = $request->attributes->get('auth_user');

        try {
            $nik = $this->generateNik();

            $employee = Employee::create([
                'user_id' => $user['id'],
                'nama_lengkap' => $request->nama_lengkap,
                'nomor_induk_karyawan' => $nik,
                'alamat' => $request->alamat,
                'branch_id' => $request->branch_id,
                'position_id' => $request->position_id,
                'tanggal_gabung' => $request->tanggal_gabung,
                'tanggal_mulai_kontrak' => $request->tanggal_mulai_kontrak,
                'tanggal_akhir_kontrak' => $request->tanggal_akhir_kontrak,
                'status' => $request->status,
            ]);

            return response()->json([
                'message' => 'Karyawan berhasil dibuat',
                'employee' => $employee,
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
        $employee = Employee::with(['branch','position'])->findOrFail($id);

        return response()->json($employee);
    }

    /**
     * Show the form for editing the specified resource.
     */
    public function edit(Employee $employee)
    {
        //
    }

    /**
     * Update the specified resource in storage.
     */
    public function update(Request $request, string $id)
    {
        $employee = Employee::findOrFail($id);

        $validator = Validator::make($request->all(), [
            'nama_lengkap' => 'sometimes|string|max:150',
            'alamat' => 'sometimes',
            'branch_id' => 'sometimes|exists:branches,id',
            'position_id' => 'sometimes|exists:positions,id',
            'tanggal_gabung' => 'sometimes|date',
            'tanggal_mulai_kontrak' => 'sometimes|date',
            'tanggal_akhir_kontrak' => 'sometimes|nullable|date',
            'status' => ['sometimes', Rule::in(Employee::STATUS_EMPLOYEE)],
        ]);

        if ($validator->fails()) {
            return response()->json([
                'message' => 'Validasi gagal',
                'errors' => $validator->errors(),
            ], 422);
        }

        $data = $request->only(['nama_lengkap', 'alamat', 'branch_id', 'position_id', 'tanggal_gabung', 'tanggal_mulai_kontrak', 'tanggal_akhir_kontrak', 'status']);
        try {
            $employee->update($data);

            return response()->json([
                'message' => 'Karyawan berhasil diperbarui',
                'employee' => $employee,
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
        $employee = Employee::findOrFail($id);
        $employee->update(['status' => 'nonaktif']);

        return response()->json([
            'message' => 'Karyawan berhasil dinonaktifkan',
            'user' => $employee,
        ]);
    }

    public function activate(string $id)
    {
        $employee = Employee::findOrFail($id);
        $employee->update(['status' => 'aktif']);

        return response()->json([
            'message' => 'Karyawan berhasil diaktifkan',
            'user' => $employee,
        ]);
    }

    public function setKontrakBerakhir(string $id)
    {
        $employee = Employee::findOrFail($id);
        $employee->update(['status' => 'kontrak_berakhir']);

        return response()->json([
            'message' => 'Karyawan berhasil di akhir kontrakan',
            'user' => $employee,
        ]);
    }

    public function orgTree(string $id)
    {
        $employee = Employee::with(['position.parentRecursive'])->findOrFail($id);

        return response()->json($employee);
    }

    public function contractAlmostUp()
    {
        $today = Carbon::today();
        $end_date = $today->copy()->addDays(30);
        // $employees = Employee::where('tanggal_akhir_kontrak', '<=', now())->orderBy('tanggal_akhir_kontrak')->get();

        $employees = Employee::with(['branch', 'position'])
            ->whereBetween('tanggal_akhir_kontrak', [$today, $end_date])
            ->where('status', 'aktif')
            ->orderBy('tanggal_akhir_kontrak')
            ->get()
            ->map(function ($employee) use ($today) {
                $employee->sisa_hari = $today->diffInDays(
                    Carbon::parse($employee->tanggal_akhir_kontrak),
                    false
                );

                return $employee;
            });
        return response()->json($employees);
    }

    private function generateNik(): string
    {
        $prefix = now()->format('Y.m');

        $lastEmployee = Employee::where('nomor_induk_karyawan', 'like', $prefix . '.%')
            ->orderBy('nomor_induk_karyawan', 'desc')
            ->lockForUpdate()
            ->first();

        $newNumber = $lastEmployee
            ? ((int) substr($lastEmployee->nomor_induk_karyawan, -5)) + 1
            : 1;

        return $prefix . '.' . str_pad($newNumber, 5, '0', STR_PAD_LEFT);
    }
}
