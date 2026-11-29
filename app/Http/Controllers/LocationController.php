<?php

namespace App\Http\Controllers;

use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class LocationController extends Controller
{
    /**
     * Active ou désactive le partage de position.
     * Désactiver efface la dernière position stockée.
     */
    public function share(Request $request): JsonResponse
    {
        $data = $request->validate([
            'sharing'  => ['required', 'boolean'],
            'lat'      => ['nullable', 'numeric', 'between:-90,90'],
            'lng'      => ['nullable', 'numeric', 'between:-180,180'],
            'accuracy' => ['nullable', 'numeric', 'min:0'],
        ]);

        $user = $request->user();
        $user->is_sharing = (bool) $data['sharing'];

        if ($user->is_sharing) {
            if (isset($data['lat'], $data['lng'])) {
                $user->last_lat        = $data['lat'];
                $user->last_lng        = $data['lng'];
                $user->last_accuracy   = $data['accuracy'] ?? null;
                $user->last_located_at = now();
            }
        } else {
            $user->last_lat        = null;
            $user->last_lng        = null;
            $user->last_accuracy   = null;
            $user->last_located_at = null;
        }

        $user->save();

        return response()->json(['sharing' => $user->is_sharing]);
    }

    /**
     * Met à jour la position, uniquement si le partage est actif.
     */
    public function update(Request $request): JsonResponse
    {
        $data = $request->validate([
            'lat'      => ['required', 'numeric', 'between:-90,90'],
            'lng'      => ['required', 'numeric', 'between:-180,180'],
            'accuracy' => ['nullable', 'numeric', 'min:0'],
        ]);

        $user = $request->user();

        if (! $user->is_sharing) {
            return response()->json(['sharing' => false]);
        }

        $user->forceFill([
            'last_lat'        => $data['lat'],
            'last_lng'        => $data['lng'],
            'last_accuracy'   => $data['accuracy'] ?? null,
            'last_located_at' => now(),
        ])->save();

        return response()->json(['sharing' => true]);
    }
}