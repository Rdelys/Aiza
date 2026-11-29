<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Relations\HasMany;
use Illuminate\Foundation\Auth\User as Authenticatable;
use Illuminate\Support\Facades\Storage;

class User extends Authenticatable
{
    protected $fillable = [
        'pseudo',
        'email',
        'password',
        'avatar',
        'first_login_at',
        'is_sharing',
        'last_lat',
        'last_lng',
        'last_accuracy',
        'last_located_at',
    ];

    protected $hidden = [
        'password',
        'remember_token',
    ];

    protected function casts(): array
    {
        return [
            'email_verified_at' => 'datetime',
            'first_login_at'    => 'datetime',
            'last_located_at'   => 'datetime',
            'is_sharing'        => 'boolean',
            'password'          => 'hashed',
        ];
    }

    public function otpCodes(): HasMany
    {
        return $this->hasMany(OtpCode::class);
    }

    public function getAvatarUrlAttribute(): ?string
    {
        return $this->avatar ? Storage::disk('public')->url($this->avatar) : null;
    }

    public function getInitialAttribute(): string
    {
        $pseudo = (string) $this->pseudo;

        return $pseudo !== '' ? mb_strtoupper(mb_substr($pseudo, 0, 1)) : '?';
    }
}