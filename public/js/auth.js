(function () {
    'use strict';

    var AIZA = window.AIZA;

    var otpForm = document.querySelector('[data-otp-form]');
    var boxes = otpForm ? Array.prototype.slice.call(otpForm.querySelectorAll('.otp__box')) : [];
    var hidden = otpForm ? otpForm.querySelector('[data-otp-hidden]') : null;
    var otpWrap = otpForm ? otpForm.querySelector('[data-otp]') : null;
    var resendBtn = document.getElementById('otp-resend');
    var timerEl = document.getElementById('otp-timer');
    var timer = null;

    var TEXTS = {
        register: {
            title: 'Vérifiez votre email',
            text: 'Entrez le code à 6 chiffres envoyé à'
        },
        first_login: {
            title: 'Première connexion',
            text: 'Pour sécuriser votre compte, entrez le code envoyé à'
        }
    };

    /* ---------------- Compte à rebours "Renvoyer" ---------------- */
    function startTimer(seconds) {
        if (!resendBtn) return;
        clearInterval(timer);

        var left = seconds;
        resendBtn.disabled = true;
        timerEl.textContent = left;

        timer = setInterval(function () {
            left -= 1;
            timerEl.textContent = left;
            if (left <= 0) {
                clearInterval(timer);
                resendBtn.disabled = false;
                resendBtn.innerHTML = 'Renvoyer le code';
            }
        }, 1000);

        resendBtn.innerHTML = 'Renvoyer le code (<span id="otp-timer">' + left + '</span>s)';
        timerEl = document.getElementById('otp-timer');
    }

    /* ---------------- Cases du code ---------------- */
    function resetBoxes(shake) {
        boxes.forEach(function (b) { b.value = ''; });
        if (shake && otpWrap) {
            otpWrap.classList.remove('is-shake');
            void otpWrap.offsetWidth;
            otpWrap.classList.add('is-shake');
        }
        if (boxes[0]) boxes[0].focus();
    }

    function isComplete() {
        return boxes.every(function (b) { return b.value.length === 1; });
    }

    function submitOtp() {
        if (otpForm.requestSubmit) {
            otpForm.requestSubmit();
        } else {
            otpForm.dispatchEvent(new Event('submit', { cancelable: true }));
        }
    }

    boxes.forEach(function (box, i) {
        box.addEventListener('input', function () {
            box.value = box.value.replace(/\D/g, '').slice(-1);
            if (box.value && i < boxes.length - 1) boxes[i + 1].focus();
            if (isComplete()) submitOtp();
        });

        box.addEventListener('keydown', function (e) {
            if (e.key === 'Backspace' && !box.value && i > 0) {
                boxes[i - 1].value = '';
                boxes[i - 1].focus();
            }
            if (e.key === 'ArrowLeft' && i > 0) boxes[i - 1].focus();
            if (e.key === 'ArrowRight' && i < boxes.length - 1) boxes[i + 1].focus();
        });

        box.addEventListener('paste', function (e) {
            e.preventDefault();
            var digits = ((e.clipboardData || window.clipboardData).getData('text') || '')
                .replace(/\D/g, '')
                .slice(0, boxes.length);

            digits.split('').forEach(function (c, k) { boxes[k].value = c; });
            boxes[Math.min(digits.length, boxes.length - 1)].focus();
            if (isComplete()) submitOtp();
        });

        box.addEventListener('focus', function () { box.select(); });
    });

    /* ---------------- Ouverture de l'étape OTP ---------------- */
    function openOtp(data) {
        var texts = TEXTS[data.purpose] || TEXTS.register;
        var modal = document.getElementById('modal-otp');

        modal.querySelector('[data-otp-title]').textContent = texts.title;
        modal.querySelector('[data-otp-text]').textContent = texts.text;
        modal.querySelector('[data-otp-email]').textContent = data.email || '';

        boxes.forEach(function (b) { b.value = ''; });
        startTimer(60);
        AIZA.switchModal('modal-otp');
    }

    /* ---------------- Réponses serveur ---------------- */
    function handle(data) {
        if (data.redirect) {
            window.location.href = data.redirect;
            return;
        }

        if (data.step === 'otp') {
            openOtp(data);
            return;
        }

        if (data.step === 'login') {
            AIZA.switchModal('modal-login');
            var loginForm = document.getElementById('form-login');
            if (loginForm && data.message) AIZA.alert(loginForm, data.message, 'success');
        }
    }

    /* ---------------- Soumission des formulaires ---------------- */
    document.querySelectorAll('form[data-auth]').forEach(function (form) {
        var busy = false;

        form.addEventListener('submit', async function (e) {
            e.preventDefault();
            if (busy) return;

            if (form === otpForm) {
                hidden.value = boxes.map(function (b) { return b.value; }).join('');
            }

            busy = true;
            var r = await AIZA.submitForm(form);
            busy = false;

            if (!r.ok) {
                if (form === otpForm) resetBoxes(true);
                if (r.data && r.data.step === 'login') AIZA.switchModal('modal-login');
                return;
            }

            handle(r.data);
        });
    });

    /* ---------------- Renvoyer le code ---------------- */
    if (resendBtn) {
        resendBtn.addEventListener('click', async function () {
            resendBtn.disabled = true;

            var r = await AIZA.post(resendBtn.getAttribute('data-url'), {});

            if (r.ok) {
                AIZA.toast('Nouveau code envoyé.', 'success');
                resetBoxes(false);
                startTimer(r.data.wait || 60);
            } else {
                AIZA.toast(r.data.message || 'Impossible de renvoyer le code.', 'error');
                startTimer(r.data.wait || 60);
            }
        });
    }
})();