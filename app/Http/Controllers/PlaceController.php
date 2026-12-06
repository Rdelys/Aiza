<?php

namespace App\Http\Controllers;

use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Cache;
use Illuminate\Support\Facades\Http;

/**
 * Recherche de lieux via Nominatim (OpenStreetMap).
 * Les appels passent par le serveur : User-Agent identifiable (obligatoire)
 * et mise en cache pour respecter la politique d'usage.
 */
class PlaceController extends Controller
{
    private const BASE = 'https://nominatim.openstreetmap.org';

    /**
     * Recherche un lieu par nom (restaurant, quartier, hôtel, adresse…).
     */
    public function search(Request $request): JsonResponse
    {
        $data = $request->validate([
            'q'   => ['required', 'string', 'min:3', 'max:120'],
            'lat' => ['nullable', 'numeric', 'between:-90,90'],
            'lng' => ['nullable', 'numeric', 'between:-180,180'],
        ]);

        $params = [
            'q'               => $data['q'],
            'format'          => 'jsonv2',
            'limit'           => 8,
            'addressdetails'  => 0,
            'accept-language' => 'fr',
        ];

        $near = '';

        // Favorise (sans l'imposer) les résultats proches de l'utilisateur
        if (isset($data['lat'], $data['lng'])) {
            $lat = (float) $data['lat'];
            $lng = (float) $data['lng'];
            $d   = 1.5;

            $params['viewbox'] = implode(',', [$lng - $d, $lat + $d, $lng + $d, $lat - $d]);
            $near = round($lat, 1) . ',' . round($lng, 1);
        }

        $key     = 'places:search:' . md5(mb_strtolower($data['q']) . '|' . $near);
        $results = Cache::get($key);

        if ($results === null) {
            try {
                $res = Http::withHeaders(['User-Agent' => $this->agent()])
                    ->timeout(8)
                    ->get(self::BASE . '/search', $params);
            } catch (\Throwable $e) {
                return response()->json(['message' => 'Recherche indisponible. Réessayez.'], 502);
            }

            if (! $res->ok()) {
                return response()->json(['message' => 'Recherche indisponible. Réessayez.'], 502);
            }

            $results = collect($res->json() ?? [])
                ->map(function (array $r) {
                    $display = (string) ($r['display_name'] ?? '');
                    $name    = trim((string) ($r['name'] ?? ''));

                    if ($name === '') {
                        $name = trim(explode(',', $display)[0] ?? '');
                    }

                    return [
                        'name'    => $name !== '' ? $name : 'Lieu',
                        'address' => $display,
                        'lat'     => (float) $r['lat'],
                        'lng'     => (float) $r['lon'],
                        'type'    => $r['type'] ?? null,
                    ];
                })
                ->values()
                ->all();

            Cache::put($key, $results, now()->addDay());
        }

        return response()->json(['results' => $results]);
    }

    /**
     * Trouve le nom / l'adresse d'un point touché sur la carte.
     */
    public function reverse(Request $request): JsonResponse
    {
        $data = $request->validate([
            'lat' => ['required', 'numeric', 'between:-90,90'],
            'lng' => ['required', 'numeric', 'between:-180,180'],
        ]);

        $lat = (float) $data['lat'];
        $lng = (float) $data['lng'];

        $key  = 'places:reverse:' . round($lat, 4) . ',' . round($lng, 4);
        $item = Cache::get($key);

        if ($item === null) {
            try {
                $res = Http::withHeaders(['User-Agent' => $this->agent()])
                    ->timeout(8)
                    ->get(self::BASE . '/reverse', [
                        'lat'             => $lat,
                        'lon'             => $lng,
                        'format'          => 'jsonv2',
                        'zoom'            => 18,
                        'accept-language' => 'fr',
                    ]);
            } catch (\Throwable $e) {
                return response()->json(['name' => '', 'address' => '']);
            }

            if (! $res->ok()) {
                return response()->json(['name' => '', 'address' => '']);
            }

            $json    = $res->json() ?? [];
            $display = (string) ($json['display_name'] ?? '');
            $name    = trim((string) ($json['name'] ?? ''));

            if ($name === '' && $display !== '') {
                $name = trim(explode(',', $display)[0] ?? '');
            }

            $item = ['name' => $name, 'address' => $display];

            Cache::put($key, $item, now()->addDay());
        }

        return response()->json($item);
    }

    private function agent(): string
    {
        return config('app.name', 'AIZA') . '/1.0 (' . config('app.url') . ')';
    }
}