<?php

return [
    /*
    | Country calling code shown in front of every stored phone number. Numbers are
    | saved WITHOUT it (local digits only); it is added when a number is displayed.
    | The frontend reads VITE_PHONE_COUNTRY_CODE — keep the two in step.
    */
    'country_code' => env('PHONE_COUNTRY_CODE', '965'),

    /* Digits in a local number (Kuwait: 8). */
    'local_length' => (int) env('PHONE_LOCAL_LENGTH', 8),
];
