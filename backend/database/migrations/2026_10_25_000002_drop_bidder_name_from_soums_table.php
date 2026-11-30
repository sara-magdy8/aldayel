<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

/**
 * اسم السوام now comes from the linked client, so the free-text bidder_name
 * goes. Before dropping it, bids with no client are linked to the client whose
 * full_name matches exactly, when exactly one does; the rest keep a null
 * client_id and lose their name.
 *
 * client_id becomes restrictOnDelete: with no name of its own, a bid whose
 * client was deleted would be left with no bidder at all.
 */
return new class extends Migration
{
    public function up(): void
    {
        DB::statement('
            UPDATE soums s
            JOIN (
                SELECT full_name, MIN(id) AS id FROM clients
                GROUP BY full_name HAVING COUNT(*) = 1
            ) c ON c.full_name = s.bidder_name
            SET s.client_id = c.id
            WHERE s.client_id IS NULL
        ');

        Schema::table('soums', function (Blueprint $table) {
            $table->dropForeign(['client_id']);
            $table->foreign('client_id')->references('id')->on('clients')->restrictOnDelete();
            $table->dropColumn('bidder_name');
        });
    }

    /** Names come back from the linked client; unlinked bids get an empty name. */
    public function down(): void
    {
        Schema::table('soums', function (Blueprint $table) {
            $table->string('bidder_name')->default('')->after('client_id');
            $table->dropForeign(['client_id']);
            $table->foreign('client_id')->references('id')->on('clients')->nullOnDelete();
        });

        DB::statement('
            UPDATE soums s JOIN clients c ON c.id = s.client_id
            SET s.bidder_name = c.full_name
        ');
    }
};
