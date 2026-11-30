<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Builder;
use Illuminate\Database\Eloquent\Relations\HasMany;
use Illuminate\Foundation\Auth\User as Authenticatable;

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

    /**
     * Utilisateurs qui sont amis (acceptés) avec cet utilisateur.
     */
    public function friendsQuery(): Builder
    {
        $id = $this->id;

        return User::query()->where(function ($w) use ($id) {
            $w->whereIn('id', function ($q) use ($id) {
                $q->select('addressee_id')
                    ->from('friendships')
                    ->where('requester_id', $id)
                    ->where('status', Friendship::ACCEPTED);
            })->orWhereIn('id', function ($q) use ($id) {
                $q->select('requester_id')
                    ->from('friendships')
                    ->where('addressee_id', $id)
                    ->where('status', Friendship::ACCEPTED);
            });
        });
    }

    /**
     * Amis qui partagent actuellement leur position AVEC cet utilisateur
     * (partage général actif + choisi pour lui + position connue).
     */
    public function sharersQuery(): Builder
    {
        $id = $this->id;

        return User::query()
            ->where('is_sharing', true)
            ->whereNotNull('last_lat')
            ->whereNotNull('last_lng')
            ->where(function ($w) use ($id) {
                $w->whereIn('id', function ($q) use ($id) {
                    $q->select('requester_id')
                        ->from('friendships')
                        ->where('addressee_id', $id)
                        ->where('status', Friendship::ACCEPTED)
                        ->where('requester_shares', true);
                })->orWhereIn('id', function ($q) use ($id) {
                    $q->select('addressee_id')
                        ->from('friendships')
                        ->where('requester_id', $id)
                        ->where('status', Friendship::ACCEPTED)
                        ->where('addressee_shares', true);
                });
            });
    }

    /**
     * Nombre d'amis avec qui cet utilisateur a choisi de partager sa position.
     */
    public function sharedWithCount(): int
    {
        $id = $this->id;

        return Friendship::where('status', Friendship::ACCEPTED)
            ->where(function ($q) use ($id) {
                $q->where(function ($a) use ($id) {
                    $a->where('requester_id', $id)->where('requester_shares', true);
                })->orWhere(function ($b) use ($id) {
                    $b->where('addressee_id', $id)->where('addressee_shares', true);
                });
            })
            ->count();
    }

    /**
     * URL relative : fonctionne quel que soit APP_URL (domaine, http/https, port).
     * Nécessite `php artisan storage:link`.
     */
    public function getAvatarUrlAttribute(): ?string
    {
        return $this->avatar ? '/storage/' . ltrim($this->avatar, '/') : null;
    }

    public function getInitialAttribute(): string
    {
        $pseudo = (string) $this->pseudo;

        return $pseudo !== '' ? mb_strtoupper(mb_substr($pseudo, 0, 1)) : '?';
    }
}