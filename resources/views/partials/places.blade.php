@push('styles')
    <link rel="stylesheet" href="{{ asset('css/places.css') }}">
@endpush

@push('scripts')
    <script src="{{ asset('js/places.js') }}"></script>
@endpush

{{-- ============ Sélecteur de lieu (recherche + carte) ============ --}}
<div class="modal" id="modal-picker" role="dialog" aria-modal="true"
     aria-labelledby="picker-title" aria-hidden="true"
     data-search-url="{{ route('lieux.recherche') }}"
     data-reverse-url="{{ route('lieux.inverse') }}">
    <div class="modal__backdrop" data-close></div>

    <div class="modal__card modal__card--map">
        <button type="button" class="modal__close" data-close aria-label="Fermer">
            <i class="fa-solid fa-xmark"></i>
        </button>

        <div class="pk-top">
            <h2 id="picker-title">Chercher un lieu</h2>

            <div class="field__control pk-search">
                <i class="fa-solid fa-magnifying-glass"></i>
                <input type="search" id="picker-q" placeholder="Hôtel, restaurant, quartier, adresse…"
                       autocomplete="off" maxlength="120" aria-label="Chercher un lieu">
            </div>
        </div>

        <div class="pk-body">
            <ul class="pk-results" id="picker-results" hidden></ul>
            <div class="pl-map" id="picker-map"></div>
        </div>

        <p class="pk-hint" id="picker-hint">
            Cherchez un lieu, ou touchez la carte pour placer un repère.
        </p>

        <div class="pk-panel" id="picker-panel" hidden>
            <div class="pk-panel__info">
                <input type="text" class="pk-name" id="picker-name" maxlength="120"
                       placeholder="Nom du lieu" aria-label="Nom du lieu">
                <small class="pk-address" id="picker-address"></small>
                <span class="pk-dist" id="picker-dist"></span>
                <small class="pk-coords" id="picker-coords"></small>
            </div>

            <div class="pk-panel__actions">
                <button type="button" class="btn btn--ghost btn--small" id="picker-view">
                    <i class="fa-solid fa-route"></i>
                    <span>Itinéraire</span>
                </button>
                <button type="button" class="btn btn--primary btn--small" id="picker-send" hidden>
                    <i class="fa-solid fa-paper-plane"></i>
                    <span>Envoyer ce lieu</span>
                </button>
            </div>
        </div>
    </div>
</div>

{{-- ============ Carte d'un lieu : position + distance par la route ============ --}}
<div class="modal" id="modal-place" role="dialog" aria-modal="true"
     aria-labelledby="place-name" aria-hidden="true">
    <div class="modal__backdrop" data-close></div>

    <div class="modal__card modal__card--map">
        <button type="button" class="modal__close" data-close aria-label="Fermer">
            <i class="fa-solid fa-xmark"></i>
        </button>

        <div class="pl-map" id="place-map"></div>

        <div class="pk-panel pk-panel--view">
            <div class="pk-panel__info">
                <strong class="pk-title" id="place-name">Lieu</strong>
                <small class="pk-address" id="place-address"></small>
                <span class="pk-dist" id="place-dist">Calcul de la distance…</span>
                <small class="pk-coords">
                    <span id="place-coords"></span>
                    <button type="button" class="pk-copy" id="place-copy" aria-label="Copier les coordonnées">
                        <i class="fa-regular fa-copy"></i> Copier
                    </button>
                </small>
            </div>

            <div class="pk-panel__actions">
                <button type="button" class="icon-btn" id="place-center" title="Tout afficher"
                        aria-label="Tout afficher sur la carte">
                    <i class="fa-solid fa-expand"></i>
                </button>
                <a class="btn btn--primary btn--small" id="place-gmaps" target="_blank" rel="noopener noreferrer">
                    <i class="fa-solid fa-diamond-turn-right"></i>
                    <span>Ouvrir l'itinéraire</span>
                </a>
            </div>
        </div>
    </div>
</div>