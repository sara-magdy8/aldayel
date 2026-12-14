<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\Client;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;

/**
 * المفضلات — the areas, building statuses and categories a client prefers.
 * Every list is optional and takes any number of options.
 */
class ClientPreferenceController extends Controller
{
    private function present(Client $client): array
    {
        return [
            'area_ids'            => $client->preferredAreas()->pluck('areas.id'),
            'building_status_ids' => $client->preferredBuildingStatuses()->pluck('building_statuses.id'),
            'property_cat_ids'    => $client->preferredPropertyCats()->pluck('property_cats.id'),
        ];
    }

    /** GET /api/clients/{client}/preferences */
    public function show(Client $client)
    {
        return response()->json($this->present($client));
    }

    /**
     * PUT /api/clients/{client}/preferences — replaces all three lists, so each
     * key must be present; an empty array clears that list.
     */
    public function update(Request $request, Client $client)
    {
        $data = $request->validate([
            'area_ids'              => 'present|array',
            'area_ids.*'            => 'integer|distinct|exists:areas,id',
            'building_status_ids'   => 'present|array',
            'building_status_ids.*' => 'integer|distinct|exists:building_statuses,id',
            'property_cat_ids'      => 'present|array',
            'property_cat_ids.*'    => 'integer|distinct|exists:property_cats,id',
        ], [
            'area_ids.*.exists'            => 'إحدى المناطق المختارة غير موجودة.',
            'building_status_ids.*.exists' => 'إحدى حالات البناء المختارة غير موجودة.',
            'property_cat_ids.*.exists'    => 'أحد التصنيفات المختارة غير موجود.',
        ]);

        DB::transaction(function () use ($client, $data) {
            $client->preferredAreas()->sync($data['area_ids']);
            $client->preferredBuildingStatuses()->sync($data['building_status_ids']);
            $client->preferredPropertyCats()->sync($data['property_cat_ids']);
        });

        return response()->json($this->present($client));
    }
}
