<?php

namespace App\Console\Commands;

use App\Models\Employee;
use Illuminate\Console\Command;

class autoKontrakAbisCommand extends Command
{
    /**
     * The name and signature of the console command.
     *
     * @var string
     */
    protected $signature = 'app:auto-kontrak-abis';

    /**
     * The console command description.
     *
     * @var string
     */
    protected $description = 'Untuk auto set status employee menjadi kontrak berakhir';

    /**
     * Execute the console command.
     */
    public function handle()
    {
        $today = now()->toDateString();
        $employees = Employee::whereDate('tanggal_akhir_kontrak', $today)
                    ->where('status', 'aktif')
                    ->get();
        if ($employees->isEmpty()) {
            $this->info('Tidak ada kontrak yang berakhir hari ini.');

            return self::SUCCESS;
        }

        foreach ($employees as $employee) {
            $employee->update([
                'status' => 'kontrak_berakhir',
            ]);

            $this->info("Employee {$employee->name} berhasil dinonaktifkan.");
        }

        return self::SUCCESS;
    }
}
