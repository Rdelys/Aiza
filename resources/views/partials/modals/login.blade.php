<div class="modal" id="modal-login" role="dialog" aria-modal="true"
     aria-labelledby="login-title" aria-hidden="true">
    <div class="modal__backdrop" data-close></div>

    <div class="modal__card">
        <button type="button" class="modal__close" data-close aria-label="Fermer">
            <i class="fa-solid fa-xmark"></i>
        </button>

        <div class="modal__head">
            <span class="modal__icon"><i class="fa-solid fa-right-to-bracket"></i></span>
            <h2 id="login-title">Content de vous revoir</h2>
            <p>Connectez-vous pour retrouver votre carte.</p>
        </div>

        <form class="form" id="form-login" action="{{ route('connexion') }}" method="POST" data-auth novalidate>
            @csrf

            <div class="form__alert" data-alert hidden></div>

            <div class="field">
                <label for="login-id">Pseudo ou email</label>
                <div class="field__control">
                    <i class="fa-solid fa-user"></i>
                    <input type="text" id="login-id" name="identifiant" autocomplete="username"
                           placeholder="Votre pseudo ou email" required>
                </div>
                <small class="field__error" data-error="identifiant"></small>
            </div>

            <div class="field">
                <label for="login-password">Mot de passe</label>
                <div class="field__control">
                    <i class="fa-solid fa-lock"></i>
                    <input type="password" id="login-password" name="password"
                           autocomplete="current-password" placeholder="Votre mot de passe" required>
                    <button type="button" class="field__eye" data-toggle-password aria-label="Afficher le mot de passe">
                        <i class="fa-solid fa-eye"></i>
                    </button>
                </div>
                <small class="field__error" data-error="password"></small>
            </div>

            <label class="check">
                <input type="checkbox" name="remember" value="1">
                <span>Se souvenir de moi</span>
            </label>

            <button type="submit" class="btn btn--primary btn--block">
                <span>Se connecter</span>
                <i class="fa-solid fa-arrow-right"></i>
            </button>

            <p class="form__switch">
                Pas encore de compte ?
                <button type="button" data-switch="modal-register">Partir avec nous</button>
            </p>
        </form>
    </div>
</div>