<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\Property;
use App\Models\Unit;
use App\Support\PropertyPresenter;

class PublicViewController extends Controller
{
    public function show(string $token)
    {
        // البحث في العقارات أولاً
        $property = Property::where('public_link_token', $token)
            ->where('public_link_enabled', true)
            // propertyCat.users feeds رقم التواصل (the category's assigned users).
            ->with(['attachments', 'propertyCat.users'])
            ->first();

        if ($property) {
            return response()->json($this->formatProperty($property));
        }

        // البحث في الوحدات
        $unit = Unit::where('public_link_token', $token)
            ->where('public_link_enabled', true)
            // activitiesLookup backs the `activity` accessor on both the unit
            // and its parent property, which the unit falls back to below.
            ->with(['images', 'activitiesLookup', 'property.activitiesLookup', 'propertyCat.users', 'property.propertyCat.users'])
            ->first();

        if ($unit) {
            return response()->json($this->formatUnit($unit));
        }

        return response()->json(['message' => 'هذا الرابط غير متاح.'], 404);
    }

    private function formatProperty(Property $property): array
    {
        return PropertyPresenter::detail($property, respectVisibility: true) + [
            'images' => $property->attachments->map(fn($a) => asset('storage/' . $a->file_path)),
        ];
    }

    private function formatUnit(Unit $unit): array
    {
        $property = $unit->property;
        // A unit's own category wins; units without one (older bulk-created
        // units) take the parent property's. Either way the office phone is
        // the last resort — see PropertyPresenter::contacts().
        $contacts = PropertyPresenter::contacts($unit->propertyCat ?? $property?->propertyCat);
        return [
            'type'         => 'unit',
            'unit_number'  => $unit->unit_number,
            // Units carry no code of their own; they show the parent property's,
            // same as the link preview (LinkPreviewController).
            'property_code' => $property?->property_code,
            'unit_type'    => $unit->unit_type,
            'category'     => $unit->unit_type,
            // Units created in bulk carry their own activities; older ones have
            // none and fall back to the parent property's.
            'activity'     => $unit->activity ?? $property?->activity,
            'floor'        => $unit->floor,
            'area'         => $unit->area,
            'rooms_count'  => $unit->rooms_count,
            // إيجار / بيع — drives the conditions heading and gates فترة السماح.
            'listing_type' => $unit->listing_type,
            'description'  => $unit->description,
            'conditions'   => $unit->conditions,
            // Rental-only, same rule the unit form and the property view follow.
            'grace_period' => $unit->listing_type === 'إيجار' ? $unit->grace_period : null,
            'status'       => in_array($unit->status, ['متاح', 'محجوز']) ? $unit->status : 'محجوز',
            'price'        => $unit->public_show_price ? $unit->price : null,
            'address'      => $unit->public_show_location ? $property?->address : null,
            'location_link' => $unit->public_show_location ? $property?->location_link : null,
            'contacts'     => $unit->public_show_contact ? $contacts : [],
            // مسؤول العقار / الوسيط are internal contacts and are deliberately
            // not exposed on the public link — see PropertyPresenter::detail().
            'images'       => $unit->images->map(fn($i) => asset('storage/' . $i->image_path)),
        ];
    }
}
