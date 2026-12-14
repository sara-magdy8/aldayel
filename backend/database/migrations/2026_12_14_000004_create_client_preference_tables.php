<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

/**
 * المفضلات — the areas, building statuses and categories a client prefers.
 *
 * Plain pivots, one per list, since each is an independent multi-select. Both
 * sides cascade: a preference means nothing once its client or option is gone,
 * and must not block deleting either.
 *
 * `integer` rather than `foreignId` for area_id because areas.id is a signed
 * int(11), and a foreign key has to match its referenced column's type exactly.
 */
return new class extends Migration
{
    /** pivot table => [option column, option table] */
    private const PIVOTS = [
        'area_client'            => ['area_id', 'areas'],
        'building_status_client' => ['building_status_id', 'building_statuses'],
        'client_property_cat'    => ['property_cat_id', 'property_cats'],
    ];

    public function up(): void
    {
        foreach (self::PIVOTS as $pivot => [$column, $optionTable]) {
            Schema::create($pivot, function (Blueprint $table) use ($column, $optionTable) {
                $table->id();
                $table->foreignId('client_id')->constrained('clients')->cascadeOnDelete();
                $column === 'area_id' ? $table->integer($column) : $table->unsignedBigInteger($column);
                $table->foreign($column)->references('id')->on($optionTable)->cascadeOnDelete();
                $table->timestamps();

                $table->unique(['client_id', $column]);
            });
        }
    }

    public function down(): void
    {
        foreach (array_keys(self::PIVOTS) as $pivot) {
            Schema::dropIfExists($pivot);
        }
    }
};
