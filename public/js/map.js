(function () {
    'use strict';

    var AIZA = window.AIZA;
    var mapEl = document.getElementById('map');
    if (!mapEl || !window.L) return;

    var user = AIZA.user || {};
    var routes = AIZA.routes;

    var statusEl = document.getElementById('geo-status');
    var statusText = statusEl.querySelector('span');
    var statusIcon = statusEl.querySelector('i');
    var card = document.getElementById('share-card');
    var toggle = document.getElementById('share-toggle');
    var shareIcon = document.getElementById('share-icon');
    var shareTitle = document.getElementById('share-title');
    var shareText = document.getElementById('share-text');
    var locateBtn = document.getElementById('btn-locate');

    var DEFAULT_CENTER = [-18.8792, 47.5079]; // Antananarivo
    var SEND_EVERY_MS = 8000;

    var marker = null;
    var accuracyCircle = null;
    var firstFix = true;
    var last = null;
    var lastSent = 0;
    var sharing = !!user.sharing;

    /* ---------------- Carte ---------------- */
    var map = L.map(mapEl, { zoomControl: false, attributionControl: true })
        .setView(DEFAULT_CENTER, 13);

    L.control.zoom({ position: 'topright' }).addTo(map);

    L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', {
        maxZoom: 19,
        attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'
    }).addTo(map);

    /* ---------------- Marqueur ---------------- */
    function makeIcon() {
        return L.divIcon({
            className: 'me-wrap',
            iconSize: [56, 56],
            iconAnchor: [28, 28],
            html:
                '<div class="me">' +
                    '<span class="me__pulse"></span>' +
                    '<span class="me__pulse me__pulse--2"></span>' +
                    '<span class="me__dot">' + AIZA.avatarHtml(user.avatar, user.initial) + '</span>' +
                '</div>'
        });
    }

    document.addEventListener('aiza:user-updated', function (e) {
        user.avatar = e.detail.avatar_url;
        user.initial = e.detail.initial;
        user.pseudo = e.detail.pseudo;
        if (marker) marker.setIcon(makeIcon());
    });

    /* ---------------- Statut ---------------- */
    function setStatus(type, message, iconClass, autoHide) {
        statusEl.className = 'map__status is-' + type;
        statusText.textContent = message;
        statusIcon.className = iconClass;

        if (autoHide) {
            setTimeout(function () { statusEl.classList.add('is-hide'); }, 3500);
        }
    }

    /* ---------------- Partage ---------------- */
    function renderShare(on) {
        card.classList.toggle('is-on', on);
        toggle.checked = on;
        shareIcon.className = on ? 'fa-solid fa-eye' : 'fa-solid fa-eye-slash';
        shareTitle.textContent = on ? 'Position partagée' : 'Visible par vous seul';
        shareText.textContent = on
            ? 'Vos amis peuvent voir où vous êtes. Désactivez pour arrêter.'
            : 'Activez le partage pour que vos amis vous voient.';
    }

    function pushPosition(force) {
        if (!sharing || !last) return;

        var now = Date.now();
        if (!force && now - lastSent < SEND_EVERY_MS) return;
        lastSent = now;

        AIZA.post(routes.position, last);
    }

    toggle.addEventListener('change', async function () {
        var wanted = toggle.checked;
        toggle.disabled = true;

        var payload = { sharing: wanted };
        if (wanted && last) {
            payload.lat = last.lat;
            payload.lng = last.lng;
            payload.accuracy = last.accuracy;
        }

        var r = await AIZA.post(routes.share, payload);
        toggle.disabled = false;

        if (r.ok) {
            sharing = wanted;
            renderShare(wanted);
            AIZA.toast(wanted ? 'Partage activé.' : 'Partage désactivé.', 'success');
        } else {
            renderShare(sharing);
            AIZA.toast(r.data.message || 'Impossible de modifier le partage.', 'error');
        }
    });

    /* ---------------- Géolocalisation ---------------- */
    function onPosition(p) {
        var lat = p.coords.latitude;
        var lng = p.coords.longitude;
        var acc = p.coords.accuracy;

        last = { lat: lat, lng: lng, accuracy: acc };

        if (!marker) {
            marker = L.marker([lat, lng], { icon: makeIcon(), keyboard: false }).addTo(map);
            accuracyCircle = L.circle([lat, lng], {
                radius: acc,
                color: '#ff5a4e',
                weight: 1,
                fillColor: '#ff5a4e',
                fillOpacity: 0.12
            }).addTo(map);
        } else {
            marker.setLatLng([lat, lng]);
            accuracyCircle.setLatLng([lat, lng]);
            accuracyCircle.setRadius(acc);
        }

        if (firstFix) {
            firstFix = false;
            map.flyTo([lat, lng], 17, { duration: 1.8 });
            setStatus('ok', 'Position trouvée (±' + Math.round(acc) + ' m)', 'fa-solid fa-circle-check', true);
            pushPosition(true);
            return;
        }

        pushPosition(false);
    }

    function onError(err) {
        var message = 'Position indisponible.';
        if (err.code === 1) {
            message = 'Localisation refusée. Autorisez-la dans votre navigateur (HTTPS requis).';
        } else if (err.code === 3) {
            message = 'Délai dépassé. Nouvelle tentative…';
        }
        setStatus('error', message, 'fa-solid fa-triangle-exclamation', false);
    }

    renderShare(sharing);

    if (!('geolocation' in navigator)) {
        setStatus('error', 'La géolocalisation n\'est pas supportée.', 'fa-solid fa-triangle-exclamation', false);
    } else {
        navigator.geolocation.watchPosition(onPosition, onError, {
            enableHighAccuracy: true,
            maximumAge: 3000,
            timeout: 20000
        });
    }

    locateBtn.addEventListener('click', function () {
        if (last) {
            map.flyTo([last.lat, last.lng], 17, { duration: 1.2 });
        } else {
            AIZA.toast('Position pas encore disponible.', 'error');
        }
    });
})();