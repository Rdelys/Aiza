<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Builder;
use Illuminate\Database\Eloquent\Model;

class Message extends Model
{
    public const TEXT     = 'text';
    public const POSITION = 'position';
    public const PLACE    = 'place';

    protected $fillable = [
        'sender_id',
        'recipient_id',
        'type',
        'body',
        'lat',
        'lng',
        'label',
        'address',
        'read_at',
    ];

    protected function casts(): array
    {
        return [
            'lat'     => 'float',
            'lng'     => 'float',
            'read_at' => 'datetime',
        ];
    }

    /**
     * Tous les messages échangés entre deux utilisateurs (dans les deux sens).
     */
    public function scopeBetween(Builder $query, int $a, int $b): Builder
    {
        return $query->where(function (Builder $w) use ($a, $b) {
            $w->where(function (Builder $x) use ($a, $b) {
                $x->where('sender_id', $a)->where('recipient_id', $b);
            })->orWhere(function (Builder $x) use ($a, $b) {
                $x->where('sender_id', $b)->where('recipient_id', $a);
            });
        });
    }

    public function toPayload(int $viewerId): array
    {
        return [
            'id'         => $this->id,
            'mine'       => (int) $this->sender_id === $viewerId,
            'type'       => $this->type,
            'body'       => $this->body,
            'lat'        => $this->lat !== null ? (float) $this->lat : null,
            'lng'        => $this->lng !== null ? (float) $this->lng : null,
            'label'      => $this->label,
            'address'    => $this->address,
            'created_at' => $this->created_at?->toIso8601String(),
        ];
    }
}