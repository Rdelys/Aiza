<div class="modal" id="modal-otp" role="dialog" aria-modal="true"
     aria-labelledby="otp-title" aria-hidden="true">
    <div class="modal__backdrop" data-close></div>

    <div class="modal__card">
        <button type="button" class="modal__close" data-close aria-label="Fermer">
            <i class="fa-solid fa-xmark"></i>
        </button>

        <div class="modal__head">
            <span class="modal__icon"><i class="fa-solid fa-envelope-circle-check"></i></span>
            <h2 id="otp-title" data-otp-title>Vérifiez votre email</h2>
            <p><span data-otp-text>Entrez le code envoyé à</span> <strong data-otp-email></strong></p>
        </div>

        <form class="form" id="form-otp" action="{{ route('otp.verifier') }}" method="POST"
              data-auth data-otp-form novalidate>
            @csrf

            <div class="form__alert" data-alert hidden></div>

            <input type="hidden" name="code" data-otp-hidden>

            <div class="otp" data-otp>
                @for($i = 0; $i < 6; $i++)
                    <input class="otp__box" type="text" inputmode="numeric" maxlength="1"
                           @if($i === 0) autocomplete="one-time-code" @endif
                           aria-label="Chiffre {{ $i + 1 }}">
                @endfor
            </div>
            <small class="field__error otp__error" data-error="code"></small>

            <button type="submit" class="btn btn--primary btn--block">
                <span>Valider le code</span>
                <i class="fa-solid fa-check"></i>
            </button>

            <p class="form__switch">
                Pas reçu ?
                <button type="button" id="otp-resend" data-url="{{ route('otp.renvoyer') }}" disabled>
                    Renvoyer le code (<span id="otp-timer">60</span>s)
                </button>
            </p>
        </form>
    </div>
</div>