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

    <button type="button" class="map__tool map__adjust" id="btn-adjust"
            aria-label="Ajuster ma position" title="Ajuster ma position">
        <i class="fa-solid fa-hand-pointer"></i>
    </button>

    <button type="button" class="map__tool map__locate" id="btn-locate"
            aria-label="Recentrer sur ma position" title="Recentrer sur ma position">
        <i class="fa-solid fa-location-crosshairs"></i>
    </button>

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