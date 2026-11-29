<div class="modal" id="modal-register" role="dialog" aria-modal="true"
     aria-labelledby="register-title" aria-hidden="true">
    <div class="modal__backdrop" data-close></div>

    <div class="modal__card">
        <button type="button" class="modal__close" data-close aria-label="Fermer">
            <i class="fa-solid fa-xmark"></i>
        </button>

        <div class="modal__head">
            <span class="modal__icon"><i class="fa-solid fa-user-plus"></i></span>
            <h2 id="register-title">Partir avec nous</h2>
            <p>Créez votre compte en quelques secondes.</p>
        </div>

        <form class="form" id="form-register" action="{{ route('inscription') }}" method="POST"
              enctype="multipart/form-data" data-auth novalidate>
            @csrf

            <div class="form__alert" data-alert hidden></div>

            <div class="avatar-picker">
                <label class="avatar-picker__label">
                    <span class="avatar-picker__preview" id="register-preview">
                        <i class="fa-solid fa-camera"></i>
                    </span>
                    <span class="avatar-picker__badge"><i class="fa-solid fa-plus"></i></span>
                    <input type="file" name="avatar" accept="image/png,image/jpeg,image/webp"
                           data-preview="#register-preview" aria-label="Photo de profil">
                </label>
                <small>Photo de profil (facultative)</small>
                <small class="field__error" data-error="avatar"></small>
            </div>

            <div class="field">
                <label for="register-pseudo">Pseudo</label>
                <div class="field__control">
                    <i class="fa-solid fa-at"></i>
                    <input type="text" id="register-pseudo" name="pseudo" autocomplete="username"
                           maxlength="30" placeholder="ex : tsiky_29" required>
                </div>
                <small class="field__error" data-error="pseudo"></small>
            </div>

            <div class="field">
                <label for="register-email">Email</label>
                <div class="field__control">
                    <i class="fa-solid fa-envelope"></i>
                    <input type="email" id="register-email" name="email" autocomplete="email"
                           placeholder="vous@exemple.com" required>
                </div>
                <small class="field__error" data-error="email"></small>
            </div>

            <div class="field">
                <label for="register-password">Mot de passe</label>
                <div class="field__control">
                    <i class="fa-solid fa-lock"></i>
                    <input type="password" id="register-password" name="password"
                           autocomplete="new-password" placeholder="8 caractères minimum" required>
                    <button type="button" class="field__eye" data-toggle-password aria-label="Afficher le mot de passe">
                        <i class="fa-solid fa-eye"></i>
                    </button>
                </div>
                <small class="field__error" data-error="password"></small>
            </div>

            <div class="field">
                <label for="register-password2">Confirmer le mot de passe</label>
                <div class="field__control">
                    <i class="fa-solid fa-lock"></i>
                    <input type="password" id="register-password2" name="password_confirmation"
                           autocomplete="new-password" placeholder="Retapez le mot de passe" required>
                </div>
            </div>

            <button type="submit" class="btn btn--primary btn--block">
                <span>Créer mon compte</span>
                <i class="fa-solid fa-arrow-right"></i>
            </button>

            <p class="form__switch">
                Déjà un compte ?
                <button type="button" data-switch="modal-login">Connexion</button>
            </p>
        </form>
    </div>
</div>