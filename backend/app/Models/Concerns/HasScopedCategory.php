<?php

namespace App\Models\Concerns;

use App\Models\PropertyCat;

/**
 * Keeps a record's property_cat_id on its own side's category list.
 *
 * The same name (شقة) may be one row for الإيجار and another for البيع, and the
 * category mutators resolve a name without knowing the side — the listing type
 * may not be filled in yet when they run. So the side is settled here, on save,
 * once both are known. It also moves the category along when a record is
 * switched between بيع and إيجار.
 */
trait HasScopedCategory
{
    protected static function bootHasScopedCategory(): void
    {
        static::saving(function ($model) {
            if ($model->property_cat_id === null) {
                return;
            }

            $id = PropertyCat::idOnSide((int) $model->property_cat_id, $model->categorySide());

            if ($id !== (int) $model->property_cat_id) {
                $model->property_cat_id = $id;
                $model->unsetRelation('propertyCat');
            }
        });
    }

    /** إيجار / بيع / شراء — which list this record's category comes from. */
    abstract protected function categorySide(): string;
}
