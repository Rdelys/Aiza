@php($me = auth()->user())

<div class="modal" id="modal-profile" role="dialog" aria-modal="true"
     aria-labelledby="profile-title" aria-hidden="true">
    <div class="modal__backdrop" data-close></div>

    <div class="modal__card">
        <button type="button" class="modal__close" data-close aria-label="Fermer">
            <i class="fa-solid fa-xmark"></i>
        </button>

        <div class="modal__head">
            <span class="modal__icon"><i class="fa-solid fa-user-pen"></i></span>
            <h2 id="profile-title">Mon profil</h2>
            <p>Modifiez votre pseudo et votre photo.</p>
        </div>

        <form class="form" action="{{ route('profil.update') }}" method="POST"
              enctype="multipart/form-data" data-profile novalidate>
            @csrf
            @method('PATCH')

            <div class="form__alert" data-alert hidden></div>

            <div class="avatar-picker">
                <label class="avatar-picker__label">
                    <span class="avatar-picker__preview" id="profile-preview" data-user-avatar>
                        @if($me->avatar_url)
                            <img src="{{ $me->avatar_url }}" alt="">
                        @else
                            <b>{{ $me->initial }}</b>
                        @endif
                    </span>
                    <span class="avatar-picker__badge"><i class="fa-solid fa-camera"></i></span>
                    <input type="file" name="avatar" accept="image/png,image/jpeg,image/webp"
                           data-preview="#profile-preview" aria-label="Changer la photo de profil">
                </label>
                <small>Touchez pour changer la photo</small>
                <small class="field__error" data-error="avatar"></small>
            </div>

            <div class="field">
                <label for="profile-pseudo">Pseudo</label>
                <div class="field__control">
                    <i class="fa-solid fa-at"></i>
                    <input type="text" id="profile-pseudo" name="pseudo" maxlength="30"
                           value="{{ $me->pseudo }}" autocomplete="username" required>
                </div>
                <small class="field__error" data-error="pseudo"></small>
            </div>

            <div class="field">
                <label for="profile-email">Email</label>
                <div class="field__control">
                    <i class="fa-solid fa-envelope"></i>
                    <input type="email" id="profile-email" value="{{ $me->email }}" disabled>
                </div>
            </div>

            <button type="submit" class="btn btn--primary btn--block">
                <span>Enregistrer</span>
                <i class="fa-solid fa-check"></i>
            </button>
        </form>

        {{-- Installer l'application (visible seulement si possible, géré par pwa.js) --}}
        @include('partials.install-card')

        <form action="{{ route('deconnexion') }}" method="POST" class="profile-logout">
            @csrf
            <button type="submit" class="btn btn--ghost btn--danger-soft btn--block">
                <i class="fa-solid fa-right-from-bracket"></i>
                <span>Déconnexion</span>
            </button>
        </form>
    </div>
</div>
