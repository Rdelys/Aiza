<!DOCTYPE html>
<html lang="fr">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0, viewport-fit=cover">
    <meta name="csrf-token" content="{{ csrf_token() }}">
    <meta name="theme-color" content="#0b1220">
    <title>@yield('title', 'AIZA ? — Retrouvez vos proches')</title>
    <meta name="description" content="AIZA ? : partagez votre position avec vos amis et votre famille, simplement et en toute sécurité.">

    @include('partials.pwa-head')

    <link rel="preconnect" href="https://fonts.googleapis.com">
    <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
    <link href="https://fonts.googleapis.com/css2?family=Poppins:wght@400;500;600;800&display=swap" rel="stylesheet">
    <link rel="stylesheet" href="https://cdnjs.cloudflare.com/ajax/libs/font-awesome/6.5.2/css/all.min.css">

    @auth
        <link rel="stylesheet" href="https://unpkg.com/leaflet@1.9.4/dist/leaflet.css">
    @endauth

    <link rel="stylesheet" href="{{ asset('css/base.css') }}">
    <link rel="stylesheet" href="{{ asset('css/modal.css') }}">

    @guest
        <link rel="stylesheet" href="{{ asset('css/hero.css') }}">
    @endguest

    @auth
        <link rel="stylesheet" href="{{ asset('css/header.css') }}">
        <link rel="stylesheet" href="{{ asset('css/map.css') }}">
        <link rel="stylesheet" href="{{ asset('css/friends.css') }}">
        <link rel="stylesheet" href="{{ asset('css/rail.css') }}">
    @endauth

    <link rel="stylesheet" href="{{ asset('css/pwa.css') }}">

    @stack('styles')
</head>
<body class="{{ auth()->check() ? 'is-auth' : 'is-guest' }}">

    @yield('content')

    @include('partials.pwa-install')

    <div class="toast" id="toast" role="status" aria-live="polite"></div>

    @php
        $u = auth()->user();
        $aizaUser = $u ? [
            'id'         => $u->id,
            'pseudo'     => $u->pseudo,
            'initial'    => $u->initial,
            'avatar'     => $u->avatar_url,
            'sharing'    => (bool) $u->is_sharing,
            'shareCount' => $u->sharedWithCount(),
        ] : null;
    @endphp

    <script>
        window.AIZA = {
            csrf: @json(csrf_token()),
            routes: {
                share: @json(route('position.partage')),
                position: @json(route('position.update')),
                friends: @json(url('/amis'))
            },
            user: @json($aizaUser)
        };
    </script>

    <script src="{{ asset('js/ui.js') }}"></script>

    @guest
        <script src="{{ asset('js/auth.js') }}"></script>
    @endguest

    @auth
        <script src="https://unpkg.com/leaflet@1.9.4/dist/leaflet.js"></script>
        <script src="{{ asset('js/profile.js') }}"></script>
        <script src="{{ asset('js/map.js') }}"></script>
        <script src="{{ asset('js/friends.js') }}"></script>
    @endauth

    @stack('scripts')

    <script src="{{ asset('js/pwa.js') }}"></script>
</body>
</html>
