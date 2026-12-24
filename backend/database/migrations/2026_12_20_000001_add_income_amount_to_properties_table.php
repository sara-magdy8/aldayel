<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

/**
 * مبلغ الإيراد — عقارات البيع whose حالة الاشغال is "ايراد" record the income
 * amount. Null for every other property.
 */
return new class extends Migration
{
    public function up(): void
    {
        Schema::table('properties', function (Blueprint $table) {
            $table->decimal('income_amount', 12, 3)->nullable()->after('price');
        });
    }

    public function down(): void
    {
        Schema::table('properties', function (Blueprint $table) {
            $table->dropColumn('income_amount');
        });
    }
};
