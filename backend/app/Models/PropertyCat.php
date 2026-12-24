<?php

namespace App\Models;

use App\Models\Concerns\IsLookup;
use App\Models\Concerns\ScopedToListingType;
use Illuminate\Database\Eloquent\Model;

class PropertyCat extends Model
{
    use IsLookup, ScopedToListingType;

    protected $fillable = ['name', 'for_rental', 'for_sale'];

    protected $casts = [
        'for_rental' => 'boolean',
        'for_sale'   => 'boolean',
    ];

    /**
     * The row holding this category's name on the given side: the row itself when
     * it is already there, else its same-named counterpart. Unchanged when that
     * side has no such name.
     */
    public static function idOnSide(int $id, $listingType): int
    {
        $cat = static::find($id);

        if (! $cat || $cat->{static::listingColumn($listingType)}) {
            return $id;
        }

        return static::forListing($listingType)->where('name', $cat->name)->orderBy('id')->value('id') ?? $id;
    }

    /**
     * The users responsible for this category. Shared by both sides of a
     * category that is in the الإيجار and البيع lists at once (see the
     * property_cat_user migration).
     */
    public function users()
    {
        return $this->belongsToMany(User::class, 'property_cat_user')->withTimestamps();
    }

    /**
     * The phone numbers shown as رقم التواصل for a property in this category:
     * one per assigned user, in assignment order, skipping users with no phone.
     * Eager-load `users` on the query when presenting more than one row.
     */
    public function contactPhones(): array
    {
        return $this->users
            ->pluck('phone')
            ->filter(fn ($phone) => $phone !== null && trim((string) $phone) !== '')
            ->map(fn ($phone) => \App\Support\Phone::display((string) $phone))
            ->filter()
            ->unique()
            ->values()
            ->all();
    }
}
