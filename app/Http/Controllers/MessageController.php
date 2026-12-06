<?php

namespace App\Http\Controllers;

use App\Models\Message;
use App\Models\User;
use Illuminate\Contracts\View\View;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class MessageController extends Controller
{
    /**
     * Page Messages.
     */
    public function page(): View
    {
        return view('messages.index');
    }

    /**
     * Liste des conversations (une par ami) avec dernier message et non lus.
     */
    public function conversations(Request $request): JsonResponse
    {
        $me = $request->user();

        $friends = $me->friendsQuery()->orderBy('pseudo')->get();

        $unread = Message::where('recipient_id', $me->id)
            ->whereNull('read_at')
            ->selectRaw('sender_id, count(*) as total')
            ->groupBy('sender_id')
            ->pluck('total', 'sender_id');

        $rows = $friends->map(function (User $friend) use ($me, $unread) {
            $last = Message::between($me->id, $friend->id)->latest('id')->first();

            return $this->userPayload($friend) + [
                'unread'  => (int) ($unread[$friend->id] ?? 0),
                'last'    => $last ? $last->toPayload($me->id) : null,
                'last_at' => $last?->created_at?->toIso8601String(),
            ];
        })
            ->sort(function (array $a, array $b) {
                return strcmp((string) ($b['last_at'] ?? ''), (string) ($a['last_at'] ?? ''))
                    ?: strcasecmp($a['pseudo'], $b['pseudo']);
            })
            ->values();

        return response()->json(['conversations' => $rows]);
    }

    /**
     * Nombre total de messages non lus (pastille du menu).
     */
    public function unread(Request $request): JsonResponse
    {
        $count = Message::where('recipient_id', $request->user()->id)
            ->whereNull('read_at')
            ->count();

        return response()->json(['count' => $count]);
    }

    /**
     * Messages d'une conversation. ?after=ID pour ne récupérer que les nouveaux.
     * Marque comme lus les messages reçus.
     */
    public function thread(Request $request, User $friend): JsonResponse
    {
        $me = $request->user();
        $this->ensureFriends($me, $friend);

        $after = max(0, (int) $request->query('after', 0));

        $query = Message::between($me->id, $friend->id)->where('id', '>', $after);

        $messages = $after === 0
            ? $query->latest('id')->limit(100)->get()->reverse()->values()
            : $query->orderBy('id')->limit(200)->get();

        Message::where('sender_id', $friend->id)
            ->where('recipient_id', $me->id)
            ->whereNull('read_at')
            ->update(['read_at' => now()]);

        // Plus grand id de MES messages déjà lus par l'ami (pour les coches bleues)
        $readMax = (int) Message::where('sender_id', $me->id)
            ->where('recipient_id', $friend->id)
            ->whereNotNull('read_at')
            ->max('id');

        return response()->json([
            'messages' => $messages->map(fn (Message $m) => $m->toPayload($me->id))->values(),
            'read_max' => $readMax,
        ]);
    }

    /**
     * Envoyer un message : texte, ma position, ou un lieu.
     */
    public function send(Request $request, User $friend): JsonResponse
    {
        $me = $request->user();
        $this->ensureFriends($me, $friend);

        $data = $request->validate([
            'type'    => ['required', 'in:text,position,place'],
            'body'    => ['required_if:type,text', 'nullable', 'string', 'max:2000'],
            'lat'     => ['required_if:type,position,place', 'nullable', 'numeric', 'between:-90,90'],
            'lng'     => ['required_if:type,position,place', 'nullable', 'numeric', 'between:-180,180'],
            'label'   => ['required_if:type,place', 'nullable', 'string', 'max:120'],
            'address' => ['nullable', 'string', 'max:255'],
        ], [
            'type.required'      => 'Type de message manquant.',
            'type.in'            => 'Type de message invalide.',
            'body.required_if'   => 'Écrivez un message.',
            'body.max'           => 'Message trop long (2000 caractères maximum).',
            'lat.required_if'    => 'Position manquante.',
            'lng.required_if'    => 'Position manquante.',
            'lat.between'        => 'Position invalide.',
            'lng.between'        => 'Position invalide.',
            'label.required_if'  => 'Donnez un nom au lieu.',
            'label.max'          => 'Nom du lieu trop long (120 caractères maximum).',
            'address.max'        => 'Adresse trop longue.',
        ]);

        $type = $data['type'];

        $message = Message::create([
            'sender_id'    => $me->id,
            'recipient_id' => $friend->id,
            'type'         => $type,
            'body'         => $type === Message::TEXT ? $data['body'] : null,
            'lat'          => $type === Message::TEXT ? null : $data['lat'],
            'lng'          => $type === Message::TEXT ? null : $data['lng'],
            'label'        => match ($type) {
                Message::POSITION => 'Ma position',
                Message::PLACE    => $data['label'],
                default           => null,
            },
            'address'      => $type === Message::PLACE ? ($data['address'] ?? null) : null,
        ]);

        return response()->json(['item' => $message->toPayload($me->id)], 201);
    }

    /* ---------------- Outils ---------------- */

    private function ensureFriends(User $me, User $friend): void
    {
        abort_unless(
            $me->friendsQuery()->whereKey($friend->id)->exists(),
            403,
            'Vous n\'êtes pas amis avec cette personne.'
        );
    }

    private function userPayload(User $u): array
    {
        return [
            'id'      => $u->id,
            'pseudo'  => $u->pseudo,
            'initial' => $u->initial,
            'avatar'  => $u->avatar_url,
        ];
    }
}