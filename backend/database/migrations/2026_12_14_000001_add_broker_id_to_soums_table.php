<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

/**
 * الوسيط on a غير مباشر bid becomes a client (type = وسيط) instead of free text,
 * as it already is on properties and requests.
 *
 * broker_name / broker_phone are kept: they are the only record of the broker
 * on bids entered before this column, and the model falls back to them.
 *
 * restrictOnDelete, like client_id: an indirect bid may have no bidder, so its
 * broker can be the only party it names.
 */
return new class extends Migration
{
    public function up(): void
    {
        Schema::table('soums', function (Blueprint $table) {
            $table->foreignId('broker_id')->nullable()->after('soum_type')
                ->constrained('clients')->restrictOnDelete();
        });
    }

    public function down(): void
    {
        Schema::table('soums', function (Blueprint $table) {
            $table->dropConstrainedForeignId('broker_id');
        });
    }
};
