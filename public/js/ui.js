(function () {
    'use strict';

    var AIZA = (window.AIZA = window.AIZA || {});
    var csrf = AIZA.csrf || (document.querySelector('meta[name="csrf-token"]') || {}).content;

    /* ---------------- Toast ---------------- */
    var toastEl = document.getElementById('toast');
    var toastTimer;

    AIZA.toast = function (message, type) {
        if (!toastEl) return;
        toastEl.textContent = message;
        toastEl.className = 'toast is-show' + (type ? ' is-' + type : '');
        clearTimeout(toastTimer);
        toastTimer = setTimeout(function () {
            toastEl.classList.remove('is-show');
        }, 3800);
    };

    /* ---------------- Requêtes ---------------- */
    AIZA.request = async function (url, body, isJson) {
        var headers = {
            'Accept': 'application/json',
            'X-CSRF-TOKEN': csrf,
            'X-Requested-With': 'XMLHttpRequest'
        };

        if (isJson) {
            headers['Content-Type'] = 'application/json';
            body = JSON.stringify(body);
        }

        try {
            var res = await fetch(url, {
                method: 'POST',
                headers: headers,
                body: body,
                credentials: 'same-origin'
            });

            var data = {};
            try { data = await res.json(); } catch (e) { data = {}; }

            if (res.status === 419) data.message = 'Session expirée. Rechargez la page.';
            if (res.status === 429 && !data.wait) data.message = 'Trop de tentatives. Patientez un instant.';

            return { ok: res.ok, status: res.status, data: data };
        } catch (e) {
            return { ok: false, status: 0, data: { message: 'Connexion impossible. Vérifiez votre réseau.' } };
        }
    };

    AIZA.post = function (url, data) {
        return AIZA.request(url, data || {}, true);
    };

    /* ---------------- Formulaires ---------------- */
    AIZA.alert = function (form, message, type) {
        var box = form.querySelector('[data-alert]');
        if (!box) return AIZA.toast(message, type);
        box.textContent = message;
        box.className = 'form__alert is-' + (type || 'error');
        box.hidden = false;
    };

    function clearForm(form) {
        form.querySelectorAll('[data-error]').forEach(function (el) { el.textContent = ''; });
        form.querySelectorAll('.field.has-error').forEach(function (el) { el.classList.remove('has-error'); });
        var box = form.querySelector('[data-alert]');
        if (box) { box.hidden = true; box.textContent = ''; }
    }

    AIZA.submitForm = async function (form) {
        clearForm(form);

        var btn = form.querySelector('[type="submit"]');
        if (btn) { btn.disabled = true; btn.classList.add('is-loading'); }

        var r = await AIZA.request(form.action, new FormData(form));

        if (btn) { btn.disabled = false; btn.classList.remove('is-loading'); }

        if (!r.ok) {
            var shown = false;
            var errors = r.data.errors;

            if (errors) {
                Object.keys(errors).forEach(function (key) {
                    var el = form.querySelector('[data-error="' + key + '"]');
                    if (el) {
                        el.textContent = errors[key][0];
                        var field = el.closest('.field');
                        if (field) field.classList.add('has-error');
                        shown = true;
                    }
                });
            }

            if (!shown) AIZA.alert(form, r.data.message || 'Une erreur est survenue.', 'error');
        }

        return r;
    };

    /* ---------------- Avatar ---------------- */
    AIZA.avatarHtml = function (url, initial) {
        if (url) return '<img src="' + String(url).replace(/"/g, '&quot;') + '" alt="">';
        return '<b>' + (initial || '?') + '</b>';
    };

    /* ---------------- Modales ---------------- */
    function openModal(id) {
        var modal = document.getElementById(id);
        if (!modal) return;

        modal.classList.add('is-open');
        modal.setAttribute('aria-hidden', 'false');
        document.body.classList.add('modal-open');

        setTimeout(function () {
            var first = modal.querySelector('input:not([type="hidden"]):not([type="file"]):not([type="checkbox"]):not([disabled])');
            if (first) first.focus({ preventScroll: true });
        }, 450);
    }

    function closeModalEl(modal) {
        modal.classList.remove('is-open');
        modal.setAttribute('aria-hidden', 'true');
        if (!document.querySelector('.modal.is-open')) {
            document.body.classList.remove('modal-open');
        }
    }

    AIZA.openModal = openModal;
    AIZA.closeModal = function (id) {
        var modal = document.getElementById(id);
        if (modal) closeModalEl(modal);
    };
    AIZA.switchModal = function (id) {
        document.querySelectorAll('.modal.is-open').forEach(closeModalEl);
        openModal(id);
    };

    /* ---------------- Menu déroulant ---------------- */
    var menu = document.getElementById('user-menu');
    var menuToggle = document.getElementById('menu-toggle');

    function closeMenu() {
        if (!menu) return;
        menu.classList.remove('is-open');
        menuToggle.setAttribute('aria-expanded', 'false');
    }

    if (menu && menuToggle) {
        menuToggle.addEventListener('click', function (e) {
            e.stopPropagation();
            var open = menu.classList.toggle('is-open');
            menuToggle.setAttribute('aria-expanded', open ? 'true' : 'false');
        });
    }

    /* ---------------- Clics globaux ---------------- */
    document.addEventListener('click', function (e) {
        var opener = e.target.closest('[data-open]');
        if (opener) {
            e.preventDefault();
            closeMenu();
            openModal(opener.getAttribute('data-open'));
            return;
        }

        var switcher = e.target.closest('[data-switch]');
        if (switcher) {
            e.preventDefault();
            AIZA.switchModal(switcher.getAttribute('data-switch'));
            return;
        }

        var closer = e.target.closest('[data-close]');
        if (closer) {
            var modal = closer.closest('.modal');
            if (modal) closeModalEl(modal);
            return;
        }

        var eye = e.target.closest('[data-toggle-password]');
        if (eye) {
            var input = eye.parentElement.querySelector('input');
            var icon = eye.querySelector('i');
            var visible = input.type === 'text';
            input.type = visible ? 'password' : 'text';
            icon.className = visible ? 'fa-solid fa-eye' : 'fa-solid fa-eye-slash';
            return;
        }

        if (menu && !menu.contains(e.target)) closeMenu();
    });

    document.addEventListener('keydown', function (e) {
        if (e.key !== 'Escape') return;
        closeMenu();
        document.querySelectorAll('.modal.is-open').forEach(closeModalEl);
    });

    /* ---------------- Aperçu de la photo ---------------- */
    document.addEventListener('change', function (e) {
        var input = e.target.closest('input[data-preview]');
        if (!input || !input.files || !input.files[0]) return;

        var target = document.querySelector(input.getAttribute('data-preview'));
        if (!target) return;

        var img = document.createElement('img');
        img.src = URL.createObjectURL(input.files[0]);
        img.alt = 'Aperçu';
        target.innerHTML = '';
        target.appendChild(img);
    });

    /* ---------------- Parallaxe (accueil) ---------------- */
    var hero = document.getElementById('hero');
    var reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    var touch = window.matchMedia('(pointer: coarse)').matches;

    if (hero && !reduce && !touch) {
        var ticking = false;

        hero.addEventListener('mousemove', function (e) {
            if (ticking) return;
            ticking = true;

            window.requestAnimationFrame(function () {
                var x = (e.clientX / window.innerWidth - 0.5) * 2;
                var y = (e.clientY / window.innerHeight - 0.5) * 2;
                hero.style.setProperty('--mx', x.toFixed(3));
                hero.style.setProperty('--my', y.toFixed(3));
                ticking = false;
            });
        });
    }
})();