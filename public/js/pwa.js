(function () {
    'use strict';

    var AIZA = window.AIZA || {};
    var ua = navigator.userAgent || '';

    var isIOS = /iphone|ipad|ipod/i.test(ua)
        || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
    var isAndroid = /android/i.test(ua);
    var isMobile = isIOS || isAndroid;

    var standalone = window.matchMedia('(display-mode: standalone)').matches
        || window.navigator.standalone === true;

    var DISMISS_KEY = 'aiza_pwa_dismissed';
    var DISMISS_DAYS = 7;

    var deferred = null;
    var bannerTimer = null;

    var banner = document.getElementById('pwa-banner');
    var dismissBtn = document.getElementById('pwa-dismiss');

    /* ---------------- Service worker ---------------- */
    if ('serviceWorker' in navigator) {
        window.addEventListener('load', function () {
            navigator.serviceWorker.register('/sw.js', { scope: '/' }).catch(function () {});
        });
    }

    /* ---------------- Outils ---------------- */
    function dismissedRecently() {
        try {
            var t = parseInt(localStorage.getItem(DISMISS_KEY), 10);
            return !!t && Date.now() - t < DISMISS_DAYS * 86400000;
        } catch (e) {
            return false;
        }
    }

    function rememberDismiss() {
        try { localStorage.setItem(DISMISS_KEY, String(Date.now())); } catch (e) { /* ignoré */ }
    }

    function canInstall() {
        return !standalone && (!!deferred || isMobile);
    }

    function refresh() {
        var show = canInstall();
        document.querySelectorAll('[data-pwa-install]').forEach(function (el) {
            // Le bouton de la bannière suit la bannière elle-même
            if (banner && banner.contains(el)) return;
            el.hidden = !show;
        });
    }

    /* ---------------- Bannière ---------------- */
    function showBanner() {
        if (!banner || !canInstall() || dismissedRecently()) return;
        banner.hidden = false;
    }

    function hideBanner(remember) {
        if (!banner || banner.hidden) return;
        if (remember) rememberDismiss();

        banner.classList.add('is-leaving');
        setTimeout(function () {
            banner.hidden = true;
            banner.classList.remove('is-leaving');
        }, 450);
    }

    function scheduleBanner() {
        clearTimeout(bannerTimer);
        bannerTimer = setTimeout(showBanner, 3500);
    }

    /* ---------------- Guide manuel ---------------- */
    function openGuide() {
        var platform = isIOS ? 'ios' : (isAndroid ? 'android' : 'desktop');

        document.querySelectorAll('#modal-install [data-platform]').forEach(function (el) {
            el.hidden = el.getAttribute('data-platform') !== platform;
        });

        if (AIZA.openModal) AIZA.openModal('modal-install');
    }

    /* ---------------- Installation ---------------- */
    async function install() {
        if (deferred) {
            var prompt = deferred;
            deferred = null;

            prompt.prompt();
            try {
                await prompt.userChoice;
            } catch (e) { /* ignoré */ }

            hideBanner(false);
            refresh();
            return;
        }

        hideBanner(false);
        openGuide();
    }

    document.addEventListener('click', function (e) {
        if (e.target.closest('[data-pwa-install]')) {
            e.preventDefault();
            install();
        }
    });

    if (dismissBtn) {
        dismissBtn.addEventListener('click', function () { hideBanner(true); });
    }

    /* ---------------- Événements du navigateur ---------------- */
    window.addEventListener('beforeinstallprompt', function (e) {
        e.preventDefault();
        deferred = e;
        refresh();
        scheduleBanner();
    });

    window.addEventListener('appinstalled', function () {
        deferred = null;
        standalone = true;
        refresh();
        hideBanner(false);
        if (AIZA.toast) AIZA.toast('Application installée !', 'success');
    });

    /* ---------------- Démarrage ---------------- */
    refresh();

    // iPhone / iPad : pas d'événement d'installation, on propose le guide
    if (isIOS) scheduleBanner();
})();