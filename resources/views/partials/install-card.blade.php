{{-- Carte d'installation : visible seulement si l'installation est possible (géré par pwa.js) --}}
<button type="button" class="install-card" data-pwa-install hidden>
    <img class="install-card__icon" src="{{ asset('icons/icon-192.png') }}" alt="" width="54" height="54">

    <span class="install-card__text">
        <strong>Installer AIZA ?</strong>
        <small>Plein écran, accès en un geste, comme une vraie application.</small>
    </span>

    <span class="install-card__go" aria-hidden="true">
        <i class="fa-solid fa-download"></i>
    </span>
</button>	
