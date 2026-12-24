<?php

namespace App\Support;

/**
 * Phone numbers are stored as local digits only (no country code); the code lives
 * in config/phone.php and is added here whenever a number is shown to someone.
 */
class Phone
{
    public static function countryCode(): string
    {
        return (string) config('phone.country_code');
    }

    /** Local digits of a stored number, tolerating legacy values that carry the code. */
    public static function local(?string $value): string
    {
        $cc     = self::countryCode();
        $length = (int) config('phone.local_length');
        $digits = preg_replace('/\D+/', '', (string) $value);

        if (str_starts_with($digits, '00' . $cc)) {
            $digits = substr($digits, 2);
        }
        if (str_starts_with($digits, $cc) && strlen($digits) > $length) {
            $digits = substr($digits, strlen($cc));
        }

        return $digits;
    }

    /** "+965 50012345" for display, or null when there is no number. */
    public static function display(?string $value): ?string
    {
        $local = self::local($value);

        return $local === '' ? null : '+' . self::countryCode() . ' ' . $local;
    }

    /** "+96550012345" for tel: links. */
    public static function dial(?string $value): ?string
    {
        $local = self::local($value);

        return $local === '' ? null : '+' . self::countryCode() . $local;
    }
}
