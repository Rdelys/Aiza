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
    var adjustBtn = document.getElementById('btn-adjust');
    var manualBar = document.getElementById('manual-bar');
    var manualAuto = document.getElementById('manual-auto');

    var DEFAULT_CENTER = [-18.8792, 47.5079]; // Antananarivo
    var SEND_EVERY_MS = 8000;
    var POOR_ACCURACY = 150; // mètres

    var manualKey = 'aiza_manual_' + user.id;
    var distKey = 'aiza_dist_' + user.id;

    var marker = null;
    var accuracyCircle = null;
    var firstFix = true;
    var last = null;
    var lastFixAt = 0;
    var lastSent = 0;
    var lastQuality = null;
    var sharing = !!user.sharing;
    var shareCount = user.shareCount || 0;
    var manual = false;
    var statusTimer = null;

    var friends = {};      // id -> { data, marker, line, label, labelEl }
    var distanceOn = {};   // id -> true
    var lastTexts = {};    // id -> "1,2 km"

    /* ---------------- Stockage local (confort uniquement) ---------------- */
    function store(key, value) {
        try {
            if (value === null) localStorage.removeItem(key);
            else localStorage.setItem(key, JSON.stringify(value));
        } catch (e) { /* ignoré */ }
    }

    function load(key) {
        try { return JSON.parse(localStorage.getItem(key)); } catch (e) { return null; }
    }

    /* ---------------- Utilitaires ---------------- */
    function fmtDistance(m) {
        if (m < 1000) return Math.round(m) + ' m';
        var km = m / 1000;
        return km.toFixed(km < 10 ? 2 : 1).replace('.', ',') + ' km';
    }

    function ago(iso) {
        if (!iso) return 'à une heure inconnue';
        var s = Math.max(0, Math.round((Date.now() - new Date(iso).getTime()) / 1000));
        if (s < 45) return 'à l\'instant';
        var m = Math.round(s / 60);
        if (m < 60) return 'il y a ' + m + ' min';
        var h = Math.round(m / 60);
        if (h < 24) return 'il y a ' + h + ' h';
        return 'il y a ' + Math.round(h / 24) + ' j';
    }

    AIZA.ago = ago;

    /* ---------------- Carte ---------------- */
    var map = L.map(mapEl, { zoomControl: false, attributionControl: true })
        .setView(DEFAULT_CENTER, 13);

    L.control.zoom({ position: 'topright' }).addTo(map);

    L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', {
        maxZoom: 19,
        attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'
    }).addTo(map);

    /* ---------------- Épingles avec photo ---------------- */
    function photoEl(url, initial) {
        var box = document.createElement('span');
        box.className = 'pin__photo';

        function letter() {
            box.innerHTML = '';
            var b = document.createElement('b');
            b.textContent = initial || '?';
            box.appendChild(b);
        }

        if (url) {
            var img = new Image();
            img.alt = '';
            img.onerror = letter;
            img.src = url;
            box.appendChild(img);
        } else {
            letter();
        }

        return box;
    }

    function buildPin(person, opts) {
        var wrap = document.createElement('div');
        wrap.className = 'pin ' + (opts.me ? 'pin--me' : 'pin--friend');

        var ground = document.createElement('span');
        ground.className = 'pin__ground';

        var tail = document.createElement('span');
        tail.className = 'pin__tail';

        var body = document.createElement('span');
        body.className = 'pin__body';
        body.appendChild(photoEl(person.avatar, person.initial));

        wrap.appendChild(ground);
        wrap.appendChild(tail);
        wrap.appendChild(body);

        if (opts.name) {
            var name = document.createElement('span');
            name.className = 'pin__name';
            name.textContent = opts.name;
            wrap.appendChild(name);
        }

        return wrap;
    }

    function pinIcon(person, opts) {
        return L.divIcon({
            className: 'pin-wrap',
            html: buildPin(person, opts),
            iconSize: [60, 82],
            iconAnchor: [30, 72],
            popupAnchor: [0, -76]
        });
    }

    function myIcon() {
        return pinIcon({ avatar: user.avatar, initial: user.initial }, { me: true });
    }

    document.addEventListener('aiza:user-updated', function (e) {
        user.avatar = e.detail.avatar_url;
        user.initial = e.detail.initial;
        user.pseudo = e.detail.pseudo;
        if (marker) marker.setIcon(myIcon());
    });

    /* ---------------- Statut ---------------- */
    function setStatus(type, message, iconClass, autoHide) {
        clearTimeout(statusTimer);
        statusEl.className = 'map__status is-' + type;
        statusText.textContent = message;
        statusIcon.className = iconClass;

        if (autoHide) {
            statusTimer = setTimeout(function () {
                statusEl.classList.add('is-hide');
            }, 3500);
        }
    }

    function reportAccuracy(acc) {
        var quality = acc > POOR_ACCURACY ? 'poor' : 'good';
        if (quality === lastQuality) return;
        lastQuality = quality;

        if (quality === 'poor') {
            setStatus(
                'warn',
                'Précision faible (±' + fmtDistance(acc) + '), fréquent sur ordinateur. Utilisez « Ajuster ma position ».',
                'fa-solid fa-triangle-exclamation',
                false
            );
        } else {
            setStatus('ok', 'Position précise (±' + Math.round(acc) + ' m)', 'fa-solid fa-circle-check', true);
        }
    }

    /* ---------------- Partage ---------------- */
    function renderShare(on) {
        card.classList.toggle('is-on', on);
        toggle.checked = on;
        shareIcon.className = on ? 'fa-solid fa-eye' : 'fa-solid fa-eye-slash';

        if (!on) {
            shareTitle.textContent = 'Visible par vous seul';
            shareText.textContent = 'Activez le partage, puis choisissez avec qui.';
        } else if (shareCount > 0) {
            shareTitle.textContent = 'Position partagée';
            shareText.textContent = 'Visible par ' + shareCount + (shareCount > 1 ? ' amis choisis.' : ' ami choisi.');
        } else {
            shareTitle.textContent = 'Partage activé';
            shareText.textContent = 'Personne ne vous voit encore. Choisissez avec qui partager.';
        }
    }

    document.addEventListener('aiza:share-count', function (e) {
        shareCount = e.detail || 0;
        renderShare(sharing);
    });

    function pushPosition(force) {
        if (!sharing || !last) return;

        var now = Date.now();
        if (!force && now - lastSent < SEND_EVERY_MS) return;
        lastSent = now;

        AIZA.post(routes.position, {
            lat: last.lat,
            lng: last.lng,
            accuracy: last.accuracy
        });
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
            document.dispatchEvent(new CustomEvent('aiza:sharing', { detail: wanted }));

            if (wanted && shareCount === 0) {
                AIZA.toast('Partage activé. Choisissez avec qui partager.', 'success');
            } else {
                AIZA.toast(wanted ? 'Partage activé.' : 'Partage désactivé.', 'success');
            }
        } else {
            renderShare(sharing);
            AIZA.toast(r.data.message || 'Impossible de modifier le partage.', 'error');
        }
    });

    /* ---------------- Mon repère ---------------- */
    function ensureMarker(lat, lng, acc) {
        if (!marker) {
            marker = L.marker([lat, lng], {
                icon: myIcon(),
                keyboard: false,
                zIndexOffset: 1000
            }).addTo(map);

            marker.on('dragend', function () {
                var p = marker.getLatLng();
                setManual(p.lat, p.lng);
            });

            accuracyCircle = L.circle([lat, lng], {
                radius: acc,
                color: '#ff5a4e',
                weight: 1,
                fillColor: '#ff5a4e',
                fillOpacity: 0.12,
                interactive: false
            }).addTo(map);
        } else {
            marker.setLatLng([lat, lng]);
            accuracyCircle.setLatLng([lat, lng]);
            accuracyCircle.setRadius(acc);
        }

        if (manual) marker.dragging.enable();
    }

    /* ---------------- Position automatique ---------------- */
    function onPosition(p) {
        if (manual) return;

        var lat = p.coords.latitude;
        var lng = p.coords.longitude;
        var acc = p.coords.accuracy;
        var now = Date.now();

        // Ignore une mesure nettement moins précise que la précédente (récente)
        if (last && !last.manual && acc > last.accuracy * 2 && now - lastFixAt < 20000) return;

        last = { lat: lat, lng: lng, accuracy: acc };
        lastFixAt = now;

        ensureMarker(lat, lng, acc);
        reportAccuracy(acc);

        if (firstFix) {
            firstFix = false;
            var zoom = acc > 1500 ? 14 : (acc > 300 ? 16 : 17);
            map.flyTo([lat, lng], zoom, { duration: 1.8 });
            pushPosition(true);
        } else {
            pushPosition(false);
        }

        refreshDistances();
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

    /* ---------------- Position manuelle ---------------- */
    function setManual(lat, lng) {
        manual = true;
        last = { lat: lat, lng: lng, accuracy: 12, manual: true };
        lastFixAt = Date.now();
        store(manualKey, { lat: lat, lng: lng });

        ensureMarker(lat, lng, 12);
        marker.dragging.enable();

        manualBar.hidden = false;
        adjustBtn.classList.add('is-active');

        pushPosition(true);
        refreshDistances();
    }

    function leaveManual() {
        manual = false;
        firstFix = true;
        lastQuality = null;
        store(manualKey, null);

        if (marker) marker.dragging.disable();
        manualBar.hidden = true;
        adjustBtn.classList.remove('is-active');

        setStatus('loading', 'Recherche de votre position…', 'fa-solid fa-spinner fa-spin', false);
    }

    adjustBtn.addEventListener('click', function () {
        if (manual) {
            AIZA.toast('Touchez la carte pour déplacer votre position.');
            return;
        }

        var c = last ? [last.lat, last.lng] : [map.getCenter().lat, map.getCenter().lng];
        setManual(c[0], c[1]);
        AIZA.toast('Touchez la carte ou glissez le repère.', 'success');
    });

    manualAuto.addEventListener('click', leaveManual);

    map.on('click', function (e) {
        if (manual) setManual(e.latlng.lat, e.latlng.lng);
    });

    locateBtn.addEventListener('click', function () {
        if (last) {
            map.flyTo([last.lat, last.lng], Math.max(map.getZoom(), 17), { duration: 1.2 });
        } else {
            AIZA.toast('Position pas encore disponible.', 'error');
        }
    });

    /* ---------------- Amis sur la carte ---------------- */
    function friendIcon(f) {
        return pinIcon({ avatar: f.avatar, initial: f.initial }, { me: false, name: f.pseudo });
    }

    function removeFriend(id) {
        var e = friends[id];
        if (!e) return;
        map.removeLayer(e.marker);
        if (e.line) map.removeLayer(e.line);
        if (e.label) map.removeLayer(e.label);
        delete friends[id];
    }

    function buildPopup(id) {
        var e = friends[id];
        var f = e.data;

        var box = document.createElement('div');
        box.className = 'fpop';

        var title = document.createElement('strong');
        title.textContent = f.pseudo;

        var sub = document.createElement('small');
        sub.textContent = 'Position : ' + ago(f.position && f.position.updated_at);

        var dist = document.createElement('div');
        dist.className = 'fpop__dist';

        var btn = document.createElement('button');
        btn.type = 'button';
        btn.className = 'fpop__btn';

        function paint() {
            btn.textContent = distanceOn[id] ? 'Masquer la distance' : 'Voir la distance';
            dist.textContent = distanceOn[id] && lastTexts[id] ? 'Distance : ' + lastTexts[id] : '';
        }

        btn.addEventListener('click', function () {
            toggleDistance(id);
            paint();
        });

        paint();
        box.appendChild(title);
        box.appendChild(sub);
        box.appendChild(dist);
        box.appendChild(btn);
        return box;
    }

    function setFriends(list) {
        var seen = {};

        list.forEach(function (f) {
            if (!f.position) return;
            seen[f.id] = true;

            var entry = friends[f.id];
            var latlng = [f.position.lat, f.position.lng];

            if (!entry) {
                var m = L.marker(latlng, { icon: friendIcon(f), keyboard: false })
                    .addTo(map)
                    .bindPopup(function () { return buildPopup(f.id); }, { closeButton: false });

                friends[f.id] = { data: f, marker: m, line: null, label: null, labelEl: null };
            } else {
                var iconChanged = entry.data.avatar !== f.avatar || entry.data.pseudo !== f.pseudo;
                entry.data = f;
                entry.marker.setLatLng(latlng);
                if (iconChanged) entry.marker.setIcon(friendIcon(f));
            }
        });

        Object.keys(friends).forEach(function (id) {
            if (!seen[id]) removeFriend(id);
        });

        refreshDistances();
    }

    /* ---------------- Distances ---------------- */
    function toggleDistance(id) {
        if (distanceOn[id]) delete distanceOn[id];
        else distanceOn[id] = true;

        store(distKey, Object.keys(distanceOn));
        refreshDistances();
        return !!distanceOn[id];
    }

    function refreshDistances() {
        var texts = {};

        Object.keys(friends).forEach(function (id) {
            var e = friends[id];
            var show = distanceOn[id] && last;

            if (!show) {
                if (e.line) { map.removeLayer(e.line); e.line = null; }
                if (e.label) { map.removeLayer(e.label); e.label = null; e.labelEl = null; }
                return;
            }

            var a = L.latLng(last.lat, last.lng);
            var b = e.marker.getLatLng();
            var text = fmtDistance(a.distanceTo(b));
            var mid = L.latLng((a.lat + b.lat) / 2, (a.lng + b.lng) / 2);

            texts[id] = text;

            if (!e.line) {
                e.line = L.polyline([a, b], {
                    color: '#38bdf8',
                    weight: 3,
                    opacity: 0.9,
                    dashArray: '8 10',
                    interactive: false
                }).addTo(map);
            } else {
                e.line.setLatLngs([a, b]);
            }

            if (!e.label) {
                e.labelEl = document.createElement('span');
                e.labelEl.className = 'dist-label';
                e.label = L.marker(mid, {
                    icon: L.divIcon({ className: 'dist-wrap', html: e.labelEl, iconSize: [0, 0] }),
                    interactive: false,
                    keyboard: false
                }).addTo(map);
            } else {
                e.label.setLatLng(mid);
            }

            e.labelEl.textContent = text;
        });

        lastTexts = texts;
        document.dispatchEvent(new CustomEvent('aiza:distances', { detail: texts }));
    }

    /* ---------------- API pour friends.js ---------------- */
    AIZA.mapApi = {
        setFriends: setFriends,
        toggleDistance: toggleDistance,
        isDistanceOn: function (id) { return !!distanceOn[id]; },
        hasMe: function () { return !!last; },
        distances: function () { return lastTexts; },
        focusFriend: function (id) {
            var e = friends[id];
            if (!e) return false;
            map.flyTo(e.marker.getLatLng(), Math.max(map.getZoom(), 16), { duration: 1.2 });
            e.marker.openPopup();
            return true;
        }
    };

    /* ---------------- Démarrage ---------------- */
    (load(distKey) || []).forEach(function (id) { distanceOn[id] = true; });

    renderShare(sharing);

    var saved = load(manualKey);
    if (saved && typeof saved.lat === 'number' && typeof saved.lng === 'number') {
        firstFix = false;
        setManual(saved.lat, saved.lng);
        map.setView([saved.lat, saved.lng], 17);
        setStatus('ok', 'Position ajustée manuellement.', 'fa-solid fa-hand-pointer', true);
    }

    if (!('geolocation' in navigator)) {
        setStatus('error', 'La géolocalisation n\'est pas supportée.', 'fa-solid fa-triangle-exclamation', false);
    } else {
        navigator.geolocation.watchPosition(onPosition, onError, {
            enableHighAccuracy: true,
            maximumAge: 0,
            timeout: 30000
        });
    }
})();