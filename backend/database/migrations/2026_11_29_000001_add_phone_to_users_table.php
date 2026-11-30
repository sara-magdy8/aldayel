<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

/**
 * An optional contact number for a system user.
 *
 * Nullable on purpose: a user is identified and signed in by email, and the
 * phone is only a way to reach them. Existing rows have none, and the form may
 * leave it blank. Stored as free text (not a number) so a leading zero or a
 * country code survives.
 */
return new class extends Migration
{
    public function up(): void
    {
        Schema::table('users', function (Blueprint $table) {
            $table->string('phone', 30)->nullable()->after('email');
        });
    }

    public function down(): void
    {
        Schema::table('users', function (Blueprint $table) {
            $table->dropColumn('phone');
        });
    }
};
