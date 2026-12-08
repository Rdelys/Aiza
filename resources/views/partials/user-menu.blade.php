@php
    $me = auth()->user();
    $pendingCount = \App\Models\Friendship::where('addressee_id', $me->id)
        ->where('status', \App\Models\Friendship::PENDING)
        ->count();
@endphp

<div class="menu" id="user-menu">

    <button type="button" class="menu__toggle" id="menu-toggle"
            aria-haspopup="true" aria-expanded="false" aria-controls="menu-panel"
            aria-label="Ouvrir le menu">
        <span class="menu__avatar" data-user-avatar>
            @if($me->avatar_url)
                <img src="{{ $me->avatar_url }}" alt="">
            @else
                <b>{{ $me->initial }}</b>
            @endif
        </span>
        <i class="fa-solid fa-chevron-down menu__chevron" aria-hidden="true"></i>
    </button>

    <nav class="menu__panel" id="menu-panel" aria-label="Menu utilisateur">

        <div class="menu__user" style="--i:0">
            <strong data-user-pseudo>{{ $me->pseudo }}</strong>
            <small>{{ $me->email }}</small>
        </div>

        <button type="button" class="menu__item" style="--i:1" data-open="modal-profile">
            <i class="fa-solid fa-user-pen"></i>
            <span>Profil</span>
        </button>

        <button type="button" class="menu__item" style="--i:2" data-open="modal-friends">
            <i class="fa-solid fa-user-group"></i>
            <span>Amis</span>
            <em class="menu__count" id="friends-count" @if(! $pendingCount) hidden @endif>{{ $pendingCount }}</em>
        </button>

        <span class="menu__item is-soon" style="--i:3" aria-disabled="true">
            <i class="fa-solid fa-comments"></i>
            <span>Messages</span>
            <em class="menu__badge">Bientôt</em>
        </span>

        {{-- Visible seulement si l'installation est possible (géré par pwa.js) --}}
        <button type="button" class="menu__item" style="--i:4" data-pwa-install hidden>
            <i class="fa-solid fa-mobile-screen-button"></i>
            <span>Installer l'application</span>
        </button>

        <div class="menu__divider" style="--i:5"></div>

        <form action="{{ route('deconnexion') }}" method="POST" style="--i:6" class="menu__logout">
            @csrf
            <button type="submit" class="menu__item menu__item--danger">
                <i class="fa-solid fa-right-from-bracket"></i>
                <span>Déconnexion</span>
            </button>
        </form>
    </nav>
</div>