<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;

class NotificationTemplate extends Model
{
    use HasFactory;

    protected $fillable = [
        'name',
        'slug',
        'variables',
        'status',
        'created_by',
    ];

    protected $casts = [
        'variables' => 'array',
    ];

    public function creator(): BelongsTo
    {
        return $this->belongsTo(User::class, 'created_by');
    }

    public function languages(): HasMany
    {
        return $this->hasMany(NotificationTemplateLang::class, 'parent_id');
    }

    public function scopeActive($query)
    {
        return $query->where('status', 'active');
    }

    public function getContentForLanguage($lang = 'en')
    {
        $language = $this->languages()->where('lang', $lang)->first();
        return $language ? $language->content : null;
    }

    public function getVariablesForLanguage($lang = 'en')
    {
        $language = $this->languages()->where('lang', $lang)->first();
        return $language && $language->variables ? json_decode($language->variables, true) : [];
    }
}