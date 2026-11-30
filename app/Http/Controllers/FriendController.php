<?php

namespace App\Http\Controllers;

use App\Models\Friendship;
use App\Models\User;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class FriendController extends Controller
{
    /**
     * Liste complète : amis, demandes reçues, demandes envoyées.
     */
    public function index(Request $request): JsonResponse
    {
        $me = $request->user();

        $rows = Friendship::with(['requester', 'addressee'])
            ->where(function ($q) use ($me) {
                $q->where('requester_id', $me->id)->orWhere('addressee_id', $me->id);
            })
            ->latest('id')
            ->get();

        $friends  = [];
        $incoming = [];
        $outgoing = [];

        foreach ($rows as $row) {
            $iAmRequester = (int) $row->requester_id === (int) $me->id;
            $other        = $iAmRequester ? $row->addressee : $row->requester;

            if (! $other) {
                continue;
            }

            if ($row->status === Friendship::ACCEPTED) {
                // L'ami me voit-il... non : est-ce que JE le vois ? (il partage avec moi)
                $visible = $row->sharedBy((int) $other->id) && $this->hasPosition($other);

                $friends[] = $this->userPayload($other) + [
                    'friendship_id' => $row->id,
                    'sharing'       => $visible,
                    'position'      => $visible ? $this->position($other) : null,
                    'i_share'       => $row->sharedBy((int) $me->id),
                ];
            } elseif ($iAmRequester) {
                $outgoing[] = $this->userPayload($other) + ['friendship_id' => $row->id];
            } else {
                $incoming[] = $this->userPayload($other) + ['friendship_id' => $row->id];
            }
        }

        usort($friends, fn ($a, $b) => ($b['sharing'] <=> $a['sharing']) ?: strcasecmp($a['pseudo'], $b['pseudo']));

        return response()->json([
            'friends'  => $friends,
            'incoming' => $incoming,
            'outgoing' => $outgoing,
        ]);
    }

    /**
     * Positions des amis qui partagent AVEC MOI (utilisé par la carte).
     */
    public function positions(Request $request): JsonResponse
    {
        $me = $request->user();

        $friends = $me->sharersQuery()
            ->get()
            ->map(fn (User $u) => $this->userPayload($u) + ['position' => $this->position($u)])
            ->values();

        $pending = Friendship::where('addressee_id', $me->id)
            ->where('status', Friendship::PENDING)
            ->count();

        return response()->json([
            'friends' => $friends,
            'pending' => $pending,
        ]);
    }

    /**
     * Recherche par pseudo.
     */
    public function search(Request $request): JsonResponse
    {
        $data = $request->validate([
            'q' => ['required', 'string', 'min:2', 'max:30'],
        ]);

        $me   = $request->user();
        $term = str_replace('%', '', trim($data['q']));

        $users = User::where('id', '!=', $me->id)
            ->whereNotNull('email_verified_at')
            ->where('pseudo', 'like', '%' . $term . '%')
            ->orderBy('pseudo')
            ->limit(8)
            ->get();

        $ids = $users->pluck('id');

        $rows = Friendship::where(function ($q) use ($me, $ids) {
            $q->where(function ($a) use ($me, $ids) {
                $a->where('requester_id', $me->id)->whereIn('addressee_id', $ids);
            })->orWhere(function ($b) use ($me, $ids) {
                $b->where('addressee_id', $me->id)->whereIn('requester_id', $ids);
            });
        })->get();

        $byOther = [];
        foreach ($rows as $row) {
            $otherId = (int) $row->requester_id === (int) $me->id ? $row->addressee_id : $row->requester_id;
            $byOther[(int) $otherId] = $row;
        }

        $results = $users->map(function (User $u) use ($byOther, $me) {
            $row    = $byOther[(int) $u->id] ?? null;
            $status = 'none';

            if ($row) {
                if ($row->status === Friendship::ACCEPTED) {
                    $status = 'friends';
                } elseif ((int) $row->requester_id === (int) $me->id) {
                    $status = 'pending_out';
                } else {
                    $status = 'pending_in';
                }
            }

            return $this->userPayload($u) + [
                'status'        => $status,
                'friendship_id' => $row?->id,
            ];
        })->values();

        return response()->json(['results' => $results]);
    }

    /**
     * Envoyer une demande d'ami.
     */
    public function send(Request $request): JsonResponse
    {
        $data = $request->validate([
            'user_id' => ['required', 'integer', 'exists:users,id'],
        ]);

        $me     = $request->user();
        $target = User::findOrFail($data['user_id']);

        if ($target->id === $me->id) {
            return response()->json(['message' => 'Vous ne pouvez pas vous ajouter vous-même.'], 422);
        }

        if (! $target->email_verified_at) {
            return response()->json(['message' => 'Cet utilisateur est introuvable.'], 422);
        }

        $existing = Friendship::where(function ($q) use ($me, $target) {
            $q->where(function ($a) use ($me, $target) {
                $a->where('requester_id', $me->id)->where('addressee_id', $target->id);
            })->orWhere(function ($b) use ($me, $target) {
                $b->where('requester_id', $target->id)->where('addressee_id', $me->id);
            });
        })->first();

        if ($existing) {
            if ($existing->status === Friendship::ACCEPTED) {
                return response()->json(['message' => 'Vous êtes déjà amis.'], 422);
            }

            if ((int) $existing->requester_id === (int) $me->id) {
                return response()->json(['message' => 'Demande déjà envoyée.'], 422);
            }

            // Il/elle avait déjà envoyé une demande : on l'accepte directement
            $existing->update(['status' => Friendship::ACCEPTED, 'accepted_at' => now()]);

            return response()->json(['message' => 'Vous êtes maintenant amis avec ' . $target->pseudo . ' !']);
        }

        Friendship::create([
            'requester_id' => $me->id,
            'addressee_id' => $target->id,
            'status'       => Friendship::PENDING,
        ]);

        return response()->json(['message' => 'Demande envoyée à ' . $target->pseudo . '.'], 201);
    }

    /**
     * Accepter une demande reçue.
     */
    public function accept(Request $request, Friendship $friendship): JsonResponse
    {
        abort_unless(
            (int) $friendship->addressee_id === (int) $request->user()->id
                && $friendship->status === Friendship::PENDING,
            403
        );

        $friendship->update(['status' => Friendship::ACCEPTED, 'accepted_at' => now()]);

        return response()->json(['message' => 'Demande acceptée.']);
    }

    /**
     * Refuser, annuler une demande ou retirer un ami.
     */
    public function remove(Request $request, Friendship $friendship): JsonResponse
    {
        $id = (int) $request->user()->id;

        abort_unless(
            (int) $friendship->requester_id === $id || (int) $friendship->addressee_id === $id,
            403
        );

        $friendship->delete();

        return response()->json(['message' => 'C\'est fait.']);
    }

    /**
     * Partager (ou arrêter de partager) MA position avec UN ami.
     */
    public function toggleShare(Request $request, Friendship $friendship): JsonResponse
    {
        $me = (int) $request->user()->id;

        abort_unless(
            $friendship->status === Friendship::ACCEPTED
                && ((int) $friendship->requester_id === $me || (int) $friendship->addressee_id === $me),
            403
        );

        $data = $request->validate([
            'share' => ['required', 'boolean'],
        ]);

        $friendship->setSharedBy($me, (bool) $data['share'])->save();

        return response()->json([
            'share' => (bool) $data['share'],
            'count' => $request->user()->sharedWithCount(),
        ]);
    }

    /**
     * Partager avec TOUS mes amis, ou retirer tout le monde.
     */
    public function shareAll(Request $request): JsonResponse
    {
        $data = $request->validate([
            'share' => ['required', 'boolean'],
        ]);

        $me    = $request->user();
        $value = (bool) $data['share'];

        Friendship::where('status', Friendship::ACCEPTED)
            ->where('requester_id', $me->id)
            ->update(['requester_shares' => $value]);

        Friendship::where('status', Friendship::ACCEPTED)
            ->where('addressee_id', $me->id)
            ->update(['addressee_shares' => $value]);

        return response()->json([
            'message' => $value
                ? 'Position partagée avec tous vos amis.'
                : 'Plus aucun ami ne voit votre position.',
            'count' => $me->sharedWithCount(),
        ]);
    }

    /* ---------------- Outils ---------------- */

    private function userPayload(User $u): array
    {
        return [
            'id'      => $u->id,
            'pseudo'  => $u->pseudo,
            'initial' => $u->initial,
            'avatar'  => $u->avatar_url,
        ];
    }

    private function hasPosition(User $u): bool
    {
        return $u->is_sharing && $u->last_lat !== null && $u->last_lng !== null;
    }

    private function position(User $u): ?array
    {
        if (! $this->hasPosition($u)) {
            return null;
        }

        return [
            'lat'        => (float) $u->last_lat,
            'lng'        => (float) $u->last_lng,
            'accuracy'   => $u->last_accuracy !== null ? (float) $u->last_accuracy : null,
            'updated_at' => $u->last_located_at?->toIso8601String(),
        ];
    }
}