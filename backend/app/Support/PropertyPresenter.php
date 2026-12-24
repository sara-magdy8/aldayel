<?php

namespace App\Support;

use App\Models\Property;
use App\Models\PropertyCat;
use App\Models\Setting;

/**
 * Single source of truth for how a property's details are presented to the
 * outside world. Both the public share link (PublicViewController) and the
 * admin PDF export read their field values from here, so a change to a label's
 * source — e.g. how "contact" resolves — only needs to happen once.
 *
 * @param bool $respectVisibility  When true (public link) the owner's
 *   public_show_* toggles gate price/address/contact and the status is
 *   normalised to متاح/محجوز. When false (admin export) everything is returned
 *   as-is, plus the extra internal fields the sheet needs.
 */
class PropertyPresenter
{
    public static function detail(Property $property, bool $respectVisibility): array
    {
        $contacts     = self::contacts($property->propertyCat);
        // An unset sale price counts as 0 ("على السوم"). A price the owner hides
        // on the public link is nulled below, so it is not confused with this.
        $displayPrice = $property->rent_amount ?? $property->price
            ?? ($property->listing_type !== 'إيجار' ? 0 : null);

        $data = [
            'type'          => 'property',
            'name'          => $property->name,
            'property_code' => $property->property_code,
            'property_type' => $property->property_type,
            'category'      => $property->category,
            'activity'      => $property->activity,
            'area'          => $property->area,
            'description'   => $property->description,
            'status'        => $respectVisibility
                ? (in_array($property->status, ['متاح', 'محجوز']) ? $property->status : 'محجوز')
                : $property->status,
            'price'         => $respectVisibility
                ? ($property->public_show_price ? $displayPrice : null)
                : $displayPrice,
            'address'       => $respectVisibility
                ? ($property->public_show_location ? $property->address : null)
                : $property->address,
            'location_link' => $respectVisibility
                ? ($property->public_show_location ? $property->location_link : null)
                : $property->location_link,
            'contacts'      => $respectVisibility
                ? ($property->public_show_contact ? $contacts : [])
                : $contacts,
            // Terms are shown on both the public link and the admin PDF.
            // grace_period is a rental-only concept; the client gates it on
            // listing_type (بيع = sale, إيجار = rental).
            'listing_type'  => $property->listing_type,
            'conditions'    => $property->conditions,
            'grace_period'  => $property->grace_period,
            // مبلغ الإيراد — بيع only. It is a money figure, so on the public link
            // it follows the same public_show_price toggle as the price.
            'income_amount' => ($property->listing_type !== 'إيجار' && $property->income_amount !== null
                && (! $respectVisibility || $property->public_show_price))
                ? (float) $property->income_amount
                : null,
            // Marketing post for the property. Not gated by a public_show_*
            // toggle — the linked Instagram post is already public, and the
            // client simply hides the button when this is empty.
            'instagram_link' => $property->instagram_link,
        ];

        // Latest السوم on the public link, for sale properties that opt in via
        // show_soum_in_pdf. Same pick as the PDF: the most recently entered bid.
        // The admin PDF fetches the soums list itself, so this is public-only.
        if ($respectVisibility && $property->show_soum_in_pdf && $property->listing_type !== 'إيجار') {
            $soum = $property->soums()->latest('id')->value('amount');
            $data['soum'] = $soum !== null ? (float) $soum : null;
        }

        // مسؤول العقار / الوسيط. These resolve through the linked clients
        // (broker_id / manager_id) via the model accessors, so eager-load
        // `broker` and `manager` on the query feeding this.
        // Internal contacts — never sent over the public share link, only on
        // the authenticated admin export.
        if (! $respectVisibility) {
            $data += [
                'manager_name'      => $property->manager_name,
                'manager_phone_num' => $property->manager_phone_num,
                'broker_name'       => $property->broker_name,
                'broker_phone_num'  => $property->broker_phone_num,
                // حالة البناء — عقارات البيع only; null on rentals.
                'building_status'   => $property->building_status,
            ];
        }

        return $data;
    }

    /**
     * رقم التواصل for the public link / PDF: the phones of the users assigned to
     * the property's category (see property_cat_user), one per line. A category
     * with no phoned users — or no category at all — falls back to the office's
     * configured phone so the sheet never goes out without a number.
     */
    public static function contacts(?PropertyCat $category): array
    {
        $phones = $category?->contactPhones() ?? [];

        if ($phones === [] && ($office = Setting::get('office_phone'))) {
            $phones = array_values(array_filter([Phone::display((string) $office)]));
        }

        return $phones;
    }
}
