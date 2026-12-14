<?php

namespace App\Services;

use App\Models\Client;
use App\Models\Property;
use Illuminate\Support\Collection;

/**
 * Which clients a sale property suits, judged by their المفضلات.
 *
 * Each list a client filled in must contain the property's value; a list left
 * empty, or a field the property itself left blank, narrows nothing — the same
 * reading PropertyMatcher gives an unstated criterion. On top of that at least
 * one criterion has to genuinely agree, so a client with no preferences is not
 * suggested for every property.
 */
class ProspectMatcher
{
    /** Criterion label => the Client relation holding that preference list. */
    private const RELATIONS = [
        'المنطقة'     => 'preferredAreas',
        'حالة البناء' => 'preferredBuildingStatuses',
        'التصنيف'     => 'preferredPropertyCats',
    ];

    /**
     * Active clients matching the property, best match first.
     *
     * @return Collection<int, array{client: Client, matched: list<string>}>
     */
    public function clientsFor(Property $property): Collection
    {
        $criteria = $this->criteria($property);
        if (! $criteria) {
            return collect();
        }

        $query = Client::query()
            ->where('status', 1)
            // The owner is selling it, not buying it.
            ->when($property->owner_id, fn ($q) => $q->where('id', '!=', $property->owner_id));

        foreach ($criteria as $label => $accepts) {
            $relation = self::RELATIONS[$label];
            $query->where(fn ($q) => $q->whereHas($relation, $accepts)->orWhereDoesntHave($relation));
        }

        $query->where(function ($q) use ($criteria) {
            foreach ($criteria as $label => $accepts) {
                $q->orWhereHas(self::RELATIONS[$label], $accepts);
            }
        });

        // Having passed the filters, a non-empty list is one that agreed.
        return $query->withCount(array_values(self::RELATIONS))->latest()->get()
            ->map(fn (Client $client) => [
                'client'  => $client,
                'matched' => array_values(array_filter(
                    array_keys($criteria),
                    fn ($label) => $client->getAttribute(str(self::RELATIONS[$label])->snake() . '_count') > 0,
                )),
            ])
            ->sortByDesc(fn ($row) => count($row['matched']))
            ->values();
    }

    /** The criteria the property states, as label => constraint on the preferred options. */
    private function criteria(Property $property): array
    {
        $criteria = [];

        if ($property->area_id) {
            $criteria['المنطقة'] = fn ($q) => $q->where('areas.id', $property->area_id);
        }
        if ($property->building_status_id) {
            $criteria['حالة البناء'] = fn ($q) => $q->where('building_statuses.id', $property->building_status_id);
        }
        if ($property->category) {
            // By name within the property's own side, not by id: rental and sale
            // hold separate rows of the same name, and saving a category resolves
            // the name to the first of them whichever side it belongs to.
            $criteria['التصنيف'] = fn ($q) => $q
                ->where('property_cats.name', $property->category)
                ->forListing($property->listing_type);
        }

        return $criteria;
    }
}
