<main class="map-screen">

    <div id="map" class="map" aria-label="Carte avec votre position"></div>
    <div class="map__vignette" aria-hidden="true"></div>

    <div class="map__status" id="geo-status" role="status">
        <i class="fa-solid fa-spinner fa-spin"></i>
        <span>Recherche de votre position…</span>
    </div>

    <button type="button" class="map__locate" id="btn-locate" aria-label="Recentrer sur ma position">
        <i class="fa-solid fa-location-crosshairs"></i>
    </button>

    <section class="share-card" id="share-card">
        <div class="share-card__info">
            <span class="share-card__icon">
                <i class="fa-solid fa-eye-slash" id="share-icon"></i>
            </span>
            <div class="share-card__text">
                <strong id="share-title">Visible par vous seul</strong>
                <small id="share-text">Activez le partage pour que vos amis vous voient.</small>
            </div>
        </div>

        <label class="switch">
            <input type="checkbox" id="share-toggle" @checked(auth()->user()->is_sharing)
                   aria-label="Partager ma position avec mes amis">
            <span class="switch__track"><span class="switch__thumb"></span></span>
        </label>
    </section>
</main>