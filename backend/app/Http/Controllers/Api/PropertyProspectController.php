<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\Client;
use App\Models\Property;
use App\Models\PropertyProspect;
use App\Services\ProspectMatcher;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\ValidationException;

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

    /**
     * POST /api/properties/{property}/prospects — adds one or more clients.
     * A client someone else added meanwhile is skipped, not an error, so it
     * does not block the rest of the selection.
     */
    public function store(Request $request, Property $property)
    {
        $data = $request->validate([
            'client_ids'   => ['required', 'array'],
            'client_ids.*' => ['required', 'integer'],
        ], [
            'client_ids.required' => 'يرجى اختيار عميل واحد على الأقل.',
        ]);

        $ids = collect($data['client_ids'])->map(fn ($id) => (int) $id)->unique()->values();

        // One query for the whole selection rather than an exists rule per id.
        if (Client::whereKey($ids)->where('status', 1)->count() !== $ids->count()) {
            throw ValidationException::withMessages([
                'client_ids' => 'بعض العملاء المختارين غير موجودين أو غير نشطين.',
            ]);
        }

        // Created one by one so each addition reaches سجل العقار (PropertyLogObserver).
        $added = DB::transaction(fn () => $ids->filter(fn ($id) => PropertyProspect::firstOrCreate(
            ['property_id' => $property->id, 'client_id' => $id],
            ['created_by' => $request->user()->id],
        )->wasRecentlyCreated)->count());

        return response()->json(['added' => $added, 'skipped' => $ids->count() - $added], 201);
    }

    /** DELETE /api/prospects/{prospect} — removes the manual entry only; a suggestion still shows. */
    public function destroy(PropertyProspect $prospect)
    {
        $prospect->delete();

        return response()->json(['message' => 'تم حذف العميل المحتمل.']);
    }
}
