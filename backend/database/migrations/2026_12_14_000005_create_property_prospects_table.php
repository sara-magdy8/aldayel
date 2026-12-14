<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

/**
 * العملاء المحتملون a user added to a property by hand. Clients suggested by
 * their المفضلات are computed on read (see ProspectMatcher) and never stored.
 *
 * created_at is the تاريخ الإضافة. Deleting a user keeps what they added.
 */
return new class extends Migration
{
    public function up(): void
    {
        Schema::create('property_prospects', function (Blueprint $table) {
            $table->id();
            $table->foreignId('property_id')->constrained('properties')->cascadeOnDelete();
            $table->foreignId('client_id')->constrained('clients')->cascadeOnDelete();
            $table->foreignId('created_by')->nullable()->constrained('users')->nullOnDelete();
            $table->timestamps();

            $table->unique(['property_id', 'client_id']);
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('property_prospects');
    }
};
