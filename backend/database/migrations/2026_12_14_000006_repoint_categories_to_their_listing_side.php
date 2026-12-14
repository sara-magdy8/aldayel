<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Support\Facades\DB;

/**
 * Saving a category used to resolve its name to the first row bearing it, so
 * بيع records ended up on the الإيجار row of the same name (and the reverse was
 * possible too). Move each one to the same-named category of its own side.
 *
 * A record whose side has no category of that name is left alone. Query builder
 * on purpose: this corrects a link, so it must not fire events, write to سجل
 * العقار or bump updated_at.
 */
return new class extends Migration
{
    public function up(): void
    {
        $cats = DB::table('property_cats')->orderBy('id')->get(['id', 'name', 'for_rental', 'for_sale']);

        foreach (['for_rental' => 0, 'for_sale' => 1] as $flag => $side) {
            $correct = $cats->where($flag, 1);

            foreach ($cats->where($flag, 0) as $wrong) {
                $target = $correct->firstWhere('name', $wrong->name);
                if (! $target) {
                    continue;
                }

                DB::table('properties')->where('listing_type', $side)
                    ->where('property_cat_id', $wrong->id)->update(['property_cat_id' => $target->id]);

                DB::table('requests')->where('request_type', $side)
                    ->where('property_cat_id', $wrong->id)->update(['property_cat_id' => $target->id]);

                // A unit's lists follow the property it sits under.
                DB::table('units')
                    ->whereIn('property_id', DB::table('properties')->where('listing_type', $side)->select('id'))
                    ->where('property_cat_id', $wrong->id)->update(['property_cat_id' => $target->id]);
            }
        }
    }

    /** Nothing to undo: which rows were wrong is not recorded, and the fixed links are valid either way. */
    public function down(): void
    {
    }
};
