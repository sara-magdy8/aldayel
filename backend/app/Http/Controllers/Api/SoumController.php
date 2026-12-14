<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\Client;
use App\Models\Property;
use App\Models\Soum;
use Illuminate\Http\Request;
use Illuminate\Validation\Rule;

/**
 * السوم — the bids recorded against a property.
 *
 * Bids are only ever listed from inside one property, so there is no global
 * index; store hangs off the property and update/destroy address the bid
 * directly. Deletion is real (the whole app dropped soft deletes).
 */
class SoumController extends Controller
{
    /**
     * The form always submits every field, so both store and update validate
     * the same way. The type decides who must be named: a مباشر bid needs its
     * bidder, a غير مباشر bid needs its broker and the bidder is optional.
     */
    private function rules(?Soum $soum = null): array
    {
        // Only active clients can be picked. On edit, the bid's current one is
        // still accepted so a since-deactivated client doesn't block saving.
        $activeClient = fn (?int $currentId) => Rule::exists('clients', 'id')->where(function ($q) use ($currentId) {
            $q->where(function ($q) use ($currentId) {
                $q->where('status', 1);
                if ($currentId) $q->orWhere('id', $currentId);
            });
        });

        return [
            'client_id'    => ['required_if:soum_type,مباشر', 'nullable', 'integer', $activeClient($soum?->client_id)],
            'soum_date'    => 'required|date',
            'amount'       => 'required|numeric|min:0',
            'soum_type'    => 'required|in:مباشر,غير مباشر',
            'broker_id'    => [
                'required_if:soum_type,غير مباشر', 'nullable', 'integer',
                $activeClient($soum?->broker_id)->where('type', Client::typeValue('وسيط')),
            ],
        ];
    }

    private function messages(): array
    {
        return [
            'client_id.required_if' => 'اسم السوام مطلوب.',
            'client_id.exists'      => 'العميل المختار غير موجود أو غير نشط.',
            'soum_date.required'    => 'التاريخ مطلوب.',
            'amount.required'       => 'مبلغ السوم مطلوب.',
            'soum_type.required'    => 'نوع السوم مطلوب.',
            'broker_id.required_if' => 'اسم الوسيط مطلوب للسوم غير المباشر.',
            'broker_id.exists'      => 'الوسيط المختار غير موجود أو غير نشط أو ليس من نوع وسيط.',
        ];
    }

    /**
     * Broker data belongs to غير مباشر only — drop it for any other type. Both
     * ids are always set, so a field the form left out is cleared on update,
     * and the pre-broker_id free text goes once the bid is saved again.
     */
    private function normaliseParties(array $data): array
    {
        $data['client_id'] = $data['client_id'] ?? null;
        $data['broker_id'] = $data['soum_type'] === Soum::TYPE_INDIRECT ? $data['broker_id'] : null;
        $data['broker_name']  = null;
        $data['broker_phone'] = null;

        return $data;
    }

    /** GET /api/properties/{property}/soums — newest bid first. */
    public function index(Property $property)
    {
        return response()->json(
            $property->soums()->with(['creator:id,name', 'client:id,full_name', 'broker:id,full_name,phone'])->orderByDesc('soum_date')->orderByDesc('id')->get()
        );
    }

    /** POST /api/properties/{property}/soums */
    public function store(Request $request, Property $property)
    {
        $data = $this->normaliseParties(
            $request->validate($this->rules(), $this->messages())
        );

        $data['property_id'] = $property->id;
        $data['created_by'] = $request->user()->id;

        return response()->json(Soum::create($data), 201);
    }

    /** PUT /api/soums/{soum} */
    public function update(Request $request, Soum $soum)
    {
        $data = $this->normaliseParties(
            $request->validate($this->rules($soum), $this->messages())
        );

        $soum->update($data);

        return response()->json($soum->fresh());
    }

    /** DELETE /api/soums/{soum} */
    public function destroy(Soum $soum)
    {
        $soum->delete();

        return response()->json(['message' => 'تم حذف السوم.']);
    }
}
