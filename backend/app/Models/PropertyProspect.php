<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

/** A عميل محتمل added to a property by a user. */
class PropertyProspect extends Model
{
    protected $fillable = ['property_id', 'client_id', 'created_by'];

    public function property()
    {
        return $this->belongsTo(Property::class);
    }

    public function client()
    {
        return $this->belongsTo(Client::class);
    }

    public function creator()
    {
        return $this->belongsTo(User::class, 'created_by');
    }
}
