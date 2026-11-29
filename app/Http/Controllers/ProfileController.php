<?php

namespace App\Http\Controllers;

use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Storage;
use Illuminate\Validation\Rule;

class ProfileController extends Controller
{
    public function update(Request $request): JsonResponse
    {
        $user = $request->user();

        $data = $request->validate([
            'pseudo' => [
                'required', 'string', 'min:3', 'max:30', 'regex:/^[A-Za-z0-9_.-]+$/',
                Rule::unique('users', 'pseudo')->ignore($user->id),
            ],
            'avatar' => ['nullable', 'image', 'mimes:jpg,jpeg,png,webp', 'max:2048'],
        ], [
            'pseudo.required' => 'Choisissez un pseudo.',
            'pseudo.min'      => 'Le pseudo doit contenir au moins 3 caractères.',
            'pseudo.max'      => 'Le pseudo ne peut pas dépasser 30 caractères.',
            'pseudo.regex'    => 'Lettres, chiffres, point, tiret et underscore uniquement.',
            'pseudo.unique'   => 'Ce pseudo est déjà pris.',
            'avatar.image'    => 'Le fichier doit être une image.',
            'avatar.mimes'    => 'Formats acceptés : JPG, PNG, WEBP.',
            'avatar.max'      => 'Image trop lourde (2 Mo maximum).',
        ]);

        if ($request->hasFile('avatar')) {
            if ($user->avatar) {
                Storage::disk('public')->delete($user->avatar);
            }
            $user->avatar = $request->file('avatar')->store('avatars', 'public');
        }

        $user->pseudo = $data['pseudo'];
        $user->save();

        return response()->json([
            'message'    => 'Profil mis à jour.',
            'pseudo'     => $user->pseudo,
            'initial'    => $user->initial,
            'avatar_url' => $user->avatar_url,
        ]);
    }
}