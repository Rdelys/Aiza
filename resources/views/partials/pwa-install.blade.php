{{-- Bannière d'installation : page d'accueil uniquement --}}
@guest
    <aside class="pwa-banner" id="pwa-banner" hidden aria-live="polite">
        <img class="pwa-banner__icon" src="{{ asset('icons/icon-192.png') }}" alt="" width="48" height="48">

        <div class="pwa-banner__text">
            <strong>Installer AIZA ?</strong>
            <small>Ajoutez l'application sur votre écran d'accueil.</small>
        </div>

        <button type="button" class="pwa-banner__btn" data-pwa-install>Installer</button>

        <button type="button" class="pwa-banner__close" id="pwa-dismiss" aria-label="Plus tard">
            <i class="fa-solid fa-xmark"></i>
        </button>
    </aside>
@endguest

{{-- Guide d'installation (quand le navigateur ne propose pas de fenêtre automatique) --}}
<div class="modal" id="modal-install" role="dialog" aria-modal="true"
     aria-labelledby="install-title" aria-hidden="true">
    <div class="modal__backdrop" data-close></div>

    <div class="modal__card">
        <button type="button" class="modal__close" data-close aria-label="Fermer">
            <i class="fa-solid fa-xmark"></i>
        </button>

        <div class="modal__head">
            <span class="modal__icon"><i class="fa-solid fa-mobile-screen-button"></i></span>
            <h2 id="install-title">Installer AIZA ?</h2>
            <p>Utilisez AIZA ? comme une vraie application, en plein écran.</p>
        </div>

        {{-- iPhone / iPad --}}
        <ol class="install-steps" data-platform="ios" hidden>
            <li>
                <i class="fa-solid fa-arrow-up-from-bracket"></i>
                <span>Touchez <strong>Partager</strong> dans la barre de Safari.</span>
            </li>
            <li>
                <i class="fa-solid fa-square-plus"></i>
                <span>Choisissez <strong>Sur l'écran d'accueil</strong>.</span>
            </li>
            <li>
                <i class="fa-solid fa-check"></i>
                <span>Touchez <strong>Ajouter</strong> : l'icône AIZA ? apparaît.</span>
            </li>
        </ol>
        <p class="install-note" data-platform="ios" hidden>
            Sur iPhone et iPad, utilisez de préférence <strong>Safari</strong>.
        </p>

        {{-- Android --}}
        <ol class="install-steps" data-platform="android" hidden>
            <li>
                <i class="fa-solid fa-ellipsis-vertical"></i>
                <span>Ouvrez le <strong>menu</strong> du navigateur (les trois points).</span>
            </li>
            <li>
                <i class="fa-solid fa-download"></i>
                <span>Touchez <strong>Installer l'application</strong> ou <strong>Ajouter à l'écran d'accueil</strong>.</span>
            </li>
            <li>
                <i class="fa-solid fa-check"></i>
                <span>Confirmez : l'icône AIZA ? apparaît dans vos applications.</span>
            </li>
        </ol>

        {{-- Ordinateur --}}
        <ol class="install-steps" data-platform="desktop" hidden>
            <li>
                <i class="fa-solid fa-download"></i>
                <span>Cliquez sur l'icône <strong>Installer</strong> à droite de la barre d'adresse.</span>
            </li>
            <li>
                <i class="fa-solid fa-check"></i>
                <span>Confirmez : AIZA ? s'ouvre dans sa propre fenêtre.</span>
            </li>
        </ol>
    </div>
</div>