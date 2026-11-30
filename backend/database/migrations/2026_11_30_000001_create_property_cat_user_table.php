<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

/**
 * The users responsible for each property category (تصنيفات العقارات).
 *
 * A category may have several users and a user may cover several categories, so
 * this is a plain pivot. A row is per category, not per side: a category shown
 * for both الإيجار and البيع is one row with one id, so its users are shared too.
 *
 * Both sides cascade: removing a category or a user drops the assignment, which
 * is only meaningful while both exist.
 */
return new class extends Migration
{
    public function up(): void
    {
        Schema::create('property_cat_user', function (Blueprint $table) {
            $table->id();
            $table->foreignId('property_cat_id')->constrained('property_cats')->cascadeOnDelete();
            $table->foreignId('user_id')->constrained('users')->cascadeOnDelete();
            $table->timestamps();

            $table->unique(['property_cat_id', 'user_id']);
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('property_cat_user');
    }
};
