@php
    $pendingCount = \App\Models\Friendship::where('addressee_id', auth()->id())
        ->where('status', \App\Models\Friendship::PENDING)
        ->count();

    $unreadMessages = \App\Models\Message::where('recipient_id', auth()->id())
        ->whereNull('read_at')
        ->count();
@endphp

<main class="map-screen">

    <div id="map" class="map" aria-label="Carte avec votre position et celle de vos amis"></div>
    <div class="map__vignette" aria-hidden="true"></div>

    <div class="map__status is-loading" id="geo-status" role="status">
        <i class="fa-solid fa-spinner fa-spin"></i>
        <span>Recherche de votre position…</span>
    </div>

    <div class="map__manual" id="manual-bar" hidden>
        <i class="fa-solid fa-hand-pointer"></i>
        <span>Touchez la carte ou glissez le repère pour corriger votre position.</span>
        <button type="button" id="manual-auto">Reprendre le GPS</button>
    </div>

    {{-- Colonne d'actions (bas droite, façon TikTok) --}}
    <nav class="rail" aria-label="Actions">

        <a href="{{ route('messages') }}" class="rail__btn" id="rail-messages" aria-label="Messages">
            <span class="rail__ico">
                <i class="fa-solid fa-comments"></i>
                <em class="rail__badge" id="messages-count"
                    data-url="{{ route('messages.unread') }}"
                    @if(! $unreadMessages) hidden @endif>{{ $unreadMessages }}</em>
            </span>
            <span class="rail__label">Messages</span>
        </a>

        <button type="button" class="rail__btn" data-open="modal-friends" data-tab-target="friends"
                aria-label="Mes amis">
            <span class="rail__ico">
                <i class="fa-solid fa-user-group"></i>
                <em class="rail__badge" id="friends-count" @if(! $pendingCount) hidden @endif>{{ $pendingCount }}</em>
            </span>
            <span class="rail__label">Amis</span>
        </button>

        <button type="button" class="rail__btn rail__btn--accent" data-open="modal-friends"
                data-tab-target="add" aria-label="Ajouter un ami">
            <span class="rail__ico"><i class="fa-solid fa-user-plus"></i></span>
            <span class="rail__label">Ajouter</span>
        </button>

        <button type="button" class="rail__btn" data-places-open aria-label="Chercher un lieu">
            <span class="rail__ico"><i class="fa-solid fa-map-location-dot"></i></span>
            <span class="rail__label">Lieux</span>
        </button>

        <span class="rail__sep" aria-hidden="true"></span>

        <button type="button" class="rail__btn" id="btn-adjust" aria-label="Ajuster ma position">
            <span class="rail__ico"><i class="fa-solid fa-hand-pointer"></i></span>
            <span class="rail__label">Ajuster</span>
        </button>

        <button type="button" class="rail__btn" id="btn-locate" aria-label="Recentrer sur ma position">
            <span class="rail__ico"><i class="fa-solid fa-location-crosshairs"></i></span>
            <span class="rail__label">Ma position</span>
        </button>
    </nav>

    <section class="share-card" id="share-card">
        <div class="share-card__info">
            <span class="share-card__icon">
                <i class="fa-solid fa-eye-slash" id="share-icon"></i>
            </span>
            <div class="share-card__text">
                <strong id="share-title">Visible par vous seul</strong>
                <small id="share-text">Activez le partage, puis choisissez avec qui.</small>
                <button type="button" class="share-card__link" data-open="modal-friends" data-tab-target="share">
                    Choisir avec qui
                </button>
            </div>
        </div>

        <label class="switch">
            <input type="checkbox" id="share-toggle" @checked(auth()->user()->is_sharing)
                   aria-label="Activer le partage de ma position">
            <span class="switch__track"><span class="switch__thumb"></span></span>
        </label>
    </section>
</main>

@push('scripts')
    <script src="{{ asset('js/unread.js') }}"></script>
@endpush