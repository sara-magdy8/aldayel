<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\Client;
use App\Models\Property;
use App\Models\PropertyProspect;
use App\Services\ProspectMatcher;
use Illuminate\Http\Request;
use Illuminate\Validation\Rule;

/**
 * العملاء المحتملون of a property: those a user added by hand and, for عقارات
 * البيع only, the clients whose المفضلات suit it.
 */
class PropertyProspectController extends Controller
{
    private function row(Client $client, array $matched, ?PropertyProspect $prospect): array
    {
        return [
            'client_id'     => $client->id,
            'client_name'   => $client->full_name,
            'client_phone'  => $client->phone,
            // Which preferences agreed with the property; empty when only added by hand.
            'matched'       => $matched,
            // The manual entry; all null when the client is only suggested.
            'prospect_id'   => $prospect?->id,
            'added_by_name' => $prospect?->creator?->name,
            'added_at'      => $prospect?->created_at,
        ];
    }

    /**
     * GET /api/properties/{property}/prospects — manual additions first, newest
     * on top, then the suggestions. A client who is both is one row. Rentals are
     * manual only, so they carry no suggestions.
     */
    public function index(Property $property, ProspectMatcher $matcher)
    {
        $isSale  = Property::listingTypeValue($property->listing_type) === 1;
        $matches = ($isSale ? $matcher->clientsFor($property) : collect())->keyBy(fn ($m) => $m['client']->id);

        $manual = PropertyProspect::with(['client', 'creator:id,name'])
            ->where('property_id', $property->id)
            ->latest()->latest('id')
            ->get();

        $manualRows = $manual->map(fn ($p) => $this->row($p->client, $matches->get($p->client_id)['matched'] ?? [], $p));
        $suggested = $matches->except($manual->pluck('client_id')->all())
            ->map(fn ($m) => $this->row($m['client'], $m['matched'], null));

        return response()->json($manualRows->concat($suggested->values())->values());
    }

    /** POST /api/properties/{property}/prospects */
    public function store(Request $request, Property $property)
    {
        $data = $request->validate([
            'client_id' => [
                'required', 'integer',
                Rule::exists('clients', 'id')->where('status', 1),
                Rule::unique('property_prospects', 'client_id')->where('property_id', $property->id),
            ],
        ], [
            'client_id.required' => 'يرجى اختيار العميل.',
            'client_id.exists'   => 'العميل المختار غير موجود أو غير نشط.',
            'client_id.unique'   => 'تمت إضافة هذا العميل مسبقًا إلى العملاء المحتملين لهذا العقار.',
        ]);

        $prospect = PropertyProspect::create([
            'property_id' => $property->id,
            'client_id'   => $data['client_id'],
            'created_by'  => $request->user()->id,
        ]);

        return response()->json(['id' => $prospect->id], 201);
    }

    /** DELETE /api/prospects/{prospect} — removes the manual entry only; a suggestion still shows. */
    public function destroy(PropertyProspect $prospect)
    {
        $prospect->delete();

        return response()->json(['message' => 'تم حذف العميل المحتمل.']);
    }
}
