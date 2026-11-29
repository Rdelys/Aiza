<main class="hero" id="hero">

    {{-- Fond animé (parallaxe + zoom lent) --}}
    <div class="hero__bg" aria-hidden="true">
        <div class="hero__bg-img"></div>
    </div>
    <div class="hero__overlay" aria-hidden="true"></div>

    {{-- Pins flottants décoratifs --}}
    <i class="fa-solid fa-location-dot hero__float f1" aria-hidden="true"></i>
    <i class="fa-solid fa-location-dot hero__float f2" aria-hidden="true"></i>
    <i class="fa-solid fa-location-dot hero__float f3" aria-hidden="true"></i>
    <i class="fa-solid fa-location-dot hero__float f4" aria-hidden="true"></i>

    <div class="hero__content">

        <span class="hero__pin" aria-hidden="true">
            <i class="fa-solid fa-location-dot"></i>
        </span>

        <h1 class="hero__title" aria-label="AIZA ?">
            <span class="ch" style="--i:0" aria-hidden="true">A</span>
            <span class="ch" style="--i:1" aria-hidden="true">I</span>
            <span class="ch" style="--i:2" aria-hidden="true">Z</span>
            <span class="ch" style="--i:3" aria-hidden="true">A</span>
            <span class="ch q" style="--i:4" aria-hidden="true">?</span>
        </h1>

        <p class="hero__tagline">
            Où êtes-vous ? Retrouvez vos proches en un instant.
        </p>

        <ul class="hero__features">
            <li style="--i:0">
                <i class="fa-solid fa-location-crosshairs"></i>
                <strong>Partagez</strong>
                <span>Votre position en direct avec vos amis et votre famille.</span>
            </li>
            <li style="--i:1">
                <i class="fa-solid fa-user-group"></i>
                <strong>Groupes</strong>
                <span>Créez un groupe et invitez qui vous voulez.</span>
            </li>
            <li style="--i:2">
                <i class="fa-solid fa-shield-halved"></i>
                <strong>Contrôle</strong>
                <span>Vous choisissez quand partager, et quand arrêter.</span>
            </li>
        </ul>

        <div class="hero__actions">
            <button type="button" class="btn btn--primary" data-open="modal-register">
                <span>Partir avec nous</span>
                <i class="fa-solid fa-arrow-right"></i>
            </button>
            <button type="button" class="btn btn--ghost" data-open="modal-login">
                <i class="fa-solid fa-right-to-bracket"></i>
                <span>Connexion</span>
            </button>
        </div>
    </div>

    <footer class="hero__footer">
        © {{ date('Y') }} AIZA ? — Fait à Madagascar
    </footer>
</main>