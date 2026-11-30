<div class="modal" id="modal-friends" role="dialog" aria-modal="true"
     aria-labelledby="friends-title" aria-hidden="true">
    <div class="modal__backdrop" data-close></div>

    <div class="modal__card modal__card--wide">
        <button type="button" class="modal__close" data-close aria-label="Fermer">
            <i class="fa-solid fa-xmark"></i>
        </button>

        <div class="modal__head">
            <span class="modal__icon"><i class="fa-solid fa-user-group"></i></span>
            <h2 id="friends-title">Mes amis</h2>
            <p>Retrouvez vos proches et choisissez avec qui partager votre position.</p>
        </div>

        <div class="fr-tabs" role="tablist">
            <button type="button" class="fr-tab is-active" data-tab="friends" role="tab">
                <i class="fa-solid fa-user-group"></i><span>Amis</span>
            </button>
            <button type="button" class="fr-tab" data-tab="share" role="tab">
                <i class="fa-solid fa-share-nodes"></i><span>Partage</span>
            </button>
            <button type="button" class="fr-tab" data-tab="requests" role="tab">
                <i class="fa-solid fa-bell"></i><span>Demandes</span>
                <em class="fr-count" id="tab-requests-count" hidden>0</em>
            </button>
            <button type="button" class="fr-tab" data-tab="add" role="tab">
                <i class="fa-solid fa-user-plus"></i><span>Ajouter</span>
            </button>
        </div>

        {{-- Mes amis --}}
        <section class="fr-panel is-active" data-panel="friends">
            <ul class="fr-list" id="friends-list"></ul>
        </section>

        {{-- Partage ami par ami --}}
        <section class="fr-panel" data-panel="share">
            <p class="fr-hint">
                Choisissez qui peut voir votre position. Vous pouvez la partager à un seul ami,
                à plusieurs, ou à personne.
            </p>

            <p class="fr-share-state" id="share-state" hidden></p>

            <div class="fr-share-actions">
                <button type="button" class="btn btn--ghost btn--small" id="share-all">
                    <i class="fa-solid fa-users"></i>
                    <span>Tous mes amis</span>
                </button>
                <button type="button" class="btn btn--ghost btn--small btn--danger-soft" id="share-none">
                    <i class="fa-solid fa-user-slash"></i>
                    <span>Retirer tout le monde</span>
                </button>
            </div>

            <ul class="fr-list" id="share-list"></ul>
        </section>

        {{-- Demandes --}}
        <section class="fr-panel" data-panel="requests">
            <h3 class="fr-title">Reçues</h3>
            <ul class="fr-list" id="incoming-list"></ul>

            <h3 class="fr-title">Envoyées</h3>
            <ul class="fr-list" id="outgoing-list"></ul>
        </section>

        {{-- Ajouter --}}
        <section class="fr-panel" data-panel="add">
            <div class="field">
                <label for="friends-q">Chercher par pseudo</label>
                <div class="field__control">
                    <i class="fa-solid fa-magnifying-glass"></i>
                    <input type="search" id="friends-q" placeholder="ex : tsiky_29"
                           autocomplete="off" maxlength="30">
                </div>
            </div>

            <p class="fr-hint" id="friends-hint">Tapez au moins 2 lettres du pseudo de votre ami(e).</p>
            <ul class="fr-list" id="results-list"></ul>
        </section>
    </div>
</div>