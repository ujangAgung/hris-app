<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    /**
     * Run the migrations.
     */
    public function up(): void
    {
        Schema::create('employees', function (Blueprint $table) {
            $table->id();
            $table->unsignedBigInteger('user_id');
            $table->string('nama_lengkap', 150);
            $table->string('nomor_induk_karyawan')->unique();
            $table->text('alamat');
            $table->unsignedBigInteger('branch_id');
            $table->unsignedBigInteger('position_id');
            $table->date('tanggal_gabung');
            $table->date('tanggal_mulai_kontrak');
            $table->date('tanggal_akhir_kontrak')->nullable();
            $table->enum('status', [
                'aktif',
                'nonaktif',
                'kontrak_berakhir',
            ]);
            $table->timestamps();

            $table->foreign('branch_id')->references('id')->on('branches')->onDelete('cascade');
            $table->foreign('position_id')->references('id')->on('positions')->onDelete('cascade');
        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::dropIfExists('employees');
    }
};
