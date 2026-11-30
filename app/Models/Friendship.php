<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class Friendship extends Model
{
    public const PENDING  = 'pending';
    public const ACCEPTED = 'accepted';

    protected $fillable = [
        'requester_id',
        'addressee_id',
        'status',
        'requester_shares',
        'addressee_shares',
        'accepted_at',
    ];

    protected function casts(): array
    {
        return [
            'requester_shares' => 'boolean',
            'addressee_shares' => 'boolean',
            'accepted_at'      => 'datetime',
        ];
    }

    public function requester(): BelongsTo
    {
        return $this->belongsTo(User::class, 'requester_id');
    }

    public function addressee(): BelongsTo
    {
        return $this->belongsTo(User::class, 'addressee_id');
    }

    /**
     * L'utilisateur $userId partage-t-il sa position avec l'autre personne ?
     */
    public function sharedBy(int $userId): bool
    {
        return (int) $this->requester_id === $userId
            ? (bool) $this->requester_shares
            : (bool) $this->addressee_shares;
    }

    /**
     * Définit si l'utilisateur $userId partage sa position avec l'autre personne.
     */
    public function setSharedBy(int $userId, bool $value): static
    {
        if ((int) $this->requester_id === $userId) {
            $this->requester_shares = $value;
        } else {
            $this->addressee_shares = $value;
        }

        return $this;
    }
}