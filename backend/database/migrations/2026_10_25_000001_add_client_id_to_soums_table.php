<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

/**
 * The client who placed a سوم. Nullable: bids that predate this column only
 * carry a free-text bidder_name, and deleting a client keeps their bids
 * (nullOnDelete) with the name they were saved under.
 */
return new class extends Migration
{
    public function up(): void
    {
        Schema::table('soums', function (Blueprint $table) {
            $table->foreignId('client_id')->nullable()->after('property_id')
                ->constrained('clients')->nullOnDelete();
        });
    }

    public function down(): void
    {
        Schema::table('soums', function (Blueprint $table) {
            $table->dropConstrainedForeignId('client_id');
        });
    }
};
