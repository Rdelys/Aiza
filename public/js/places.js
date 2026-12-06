(function () {
    'use strict';

    var AIZA = window.AIZA;
    if (!AIZA || !window.L) return;

    var viewerModal = document.getElementById('modal-place');
    var pickerModal = document.getElementById('modal-picker');
    if (!viewerModal || !pickerModal) return;

    var user = AIZA.user || {};
    var manualKey = 'aiza_manual_' + user.id;

    var DEFAULT_CENTER = [-18.8792, 47.5079]; // Antananarivo
    var OSRM_URL = 'https://router.project-osrm.org/route/v1/driving/';
    var TILE_URL = 'https://tile.openstreetmap.org/{z}/{x}/{y}.png';
    var TILE_OPTS = {
        maxZoom: 19,
        attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'
    };

    var searchUrl = pickerModal.getAttribute('data-search-url');
    var reverseUrl = pickerModal.getAttribute('data-reverse-url');

    /* ---------------- Formats ---------------- */
    function fmtDistance(m) {
        if (m < 1000) return Math.round(m) + ' m';
        var km = m / 1000;
        return km.toFixed(km < 10 ? 2 : 1).replace('.', ',') + ' km';
    }

    function fmtDuration(s) {
        var m = Math.round(s / 60);
        if (m < 1) return '< 1 min';
        if (m < 60) return m + ' min';
        var h = Math.floor(m / 60);
        var r = m % 60;
        return h + ' h' + (r ? ' ' + ('0' + r).slice(-2) : '');
    }

    function el(tag, cls, text) {
        var n = document.createElement(tag);
        if (cls) n.className = cls;
        if (text !== undefined) n.textContent = text;
        return n;
    }

    async function getJson(url) {
        try {
            var res = await fetch(url, {
                headers: { 'Accept': 'application/json', 'X-Requested-With': 'XMLHttpRequest' },
                credentials: 'same-origin'
            });
            var data = {};
            try { data = await res.json(); } catch (e) { data = {}; }
            return { ok: res.ok, status: res.status, data: data };
        } catch (e) {
            return { ok: false, status: 0, data: {} };
        }
    }

    /* ---------------- Ma position ---------------- */
    var me = null;
    var watching = false;
    var lastNotified = null;

    function readManual() {
        try {
            var m = JSON.parse(localStorage.getItem(manualKey));
            if (m && typeof m.lat === 'number' && typeof m.lng === 'number') {
                return { lat: m.lat, lng: m.lng, accuracy: 12, manual: true };
            }
        } catch (e) { /* ignoré */ }
        return null;
    }

    function getMe() {
        return readManual() || me;
    }

    function emitMe() {
        var m = getMe();
        if (!m) return;

        if (lastNotified &&
            L.latLng(lastNotified.lat, lastNotified.lng).distanceTo(L.latLng(m.lat, m.lng)) < 60) {
            return;
        }

        lastNotified = { lat: m.lat, lng: m.lng };
        document.dispatchEvent(new CustomEvent('aiza:me', { detail: m }));
    }

    function startWatch() {
        if (watching || !('geolocation' in navigator)) return;
        watching = true;

        navigator.geolocation.watchPosition(function (p) {
            me = { lat: p.coords.latitude, lng: p.coords.longitude, accuracy: p.coords.accuracy };
            emitMe();
        }, function () { /* silencieux */ }, {
            enableHighAccuracy: true,
            maximumAge: 10000,
            timeout: 30000
        });
    }

    function requestMe() {
        var m = getMe();
        if (m) return Promise.resolve(m);
        if (!('geolocation' in navigator)) return Promise.resolve(null);

        return new Promise(function (resolve) {
            navigator.geolocation.getCurrentPosition(function (p) {
                me = { lat: p.coords.latitude, lng: p.coords.longitude, accuracy: p.coords.accuracy };
                emitMe();
                resolve(me);
            }, function () {
                resolve(null);
            }, { enableHighAccuracy: true, timeout: 12000, maximumAge: 30000 });
        });
    }

    /* ---------------- Itinéraire par la route (OSRM) ---------------- */
    var routeCache = {};
    var chain = Promise.resolve();

    function keyOf(a, b) {
        return [a.lat, a.lng, b.lat, b.lng].map(function (n) { return Number(n).toFixed(4); }).join(',');
    }

    function routeRequest(a, b) {
        var ctrl = ('AbortController' in window) ? new AbortController() : null;
        var timer = setTimeout(function () { if (ctrl) ctrl.abort(); }, 9000);

        var url = OSRM_URL + a.lng + ',' + a.lat + ';' + b.lng + ',' + b.lat +
            '?overview=full&geometries=geojson';

        return fetch(url, ctrl ? { signal: ctrl.signal } : {})
            .then(function (res) { return res.json(); })
            .then(function (json) {
                clearTimeout(timer);
                if (!json || json.code !== 'Ok' || !json.routes || !json.routes[0]) return null;

                var r = json.routes[0];
                return {
                    meters: r.distance,
                    seconds: r.duration,
                    coords: r.geometry.coordinates.map(function (c) { return [c[1], c[0]]; })
                };
            })
            .catch(function () {
                clearTimeout(timer);
                return null;
            });
    }

    /**
     * Retourne une promesse : { meters, seconds, coords } ou null.
     * Les requêtes sont mises en file (une à la fois) pour ménager le serveur OSRM.
     */
    function route(a, b) {
        var k = keyOf(a, b);
        var cached = routeCache[k];
        if (cached && Date.now() - cached.at < 120000) return cached.promise;

        var p = chain.then(function () { return routeRequest(a, b); });
        chain = p.then(function () {
            return new Promise(function (resolve) { setTimeout(resolve, 250); });
        });

        routeCache[k] = { at: Date.now(), promise: p };
        p.then(function (res) { if (!res) delete routeCache[k]; });

        return p;
    }

    /**
     * Distance entre moi et un point : par la route si possible,
     * sinon à vol d'oiseau.
     */
    function distanceInfo(pt) {
        var m = getMe();

        if (!m) {
            startWatch();
            return Promise.resolve({ none: true, road: false, text: '' });
        }

        var straight = L.latLng(m.lat, m.lng).distanceTo(L.latLng(pt.lat, pt.lng));

        if (straight < 30) {
            return Promise.resolve({ road: true, text: 'Vous êtes ici', meters: straight, seconds: 0, route: null });
        }

        return route(m, pt).then(function (r) {
            if (r) {
                return {
                    road: true,
                    text: fmtDistance(r.meters) + ' · ' + fmtDuration(r.seconds),
                    meters: r.meters,
                    seconds: r.seconds,
                    route: r
                };
            }

            return {
                road: false,
                text: '≈ ' + fmtDistance(straight) + ' (vol d\'oiseau)',
                meters: straight,
                route: null
            };
        });
    }

    function paintDist(node, info) {
        node.classList.remove('is-direct', 'is-none');

        if (info.none) {
            node.textContent = 'Activez la localisation pour voir la distance.';
            node.classList.add('is-none');
        } else {
            node.textContent = info.road ? info.text + ' par la route' : info.text;
            if (!info.road) node.classList.add('is-direct');
        }
    }

    /* ---------------- Icônes ---------------- */
    function placeIcon() {
        return L.divIcon({
            className: 'pl-pin-wrap',
            html: '<i class="fa-solid fa-location-dot pl-pin"></i>',
            iconSize: [32, 40],
            iconAnchor: [16, 38]
        });
    }

    function meIcon() {
        return L.divIcon({
            className: 'pl-pin-wrap',
            html: '<span class="pl-me"></span>',
            iconSize: [18, 18],
            iconAnchor: [9, 9]
        });
    }

    /* ============================================================
       CARTE D'UN LIEU (viewer)
       ============================================================ */
    var vName = document.getElementById('place-name');
    var vAddress = document.getElementById('place-address');
    var vDist = document.getElementById('place-dist');
    var vCoords = document.getElementById('place-coords');
    var vCopy = document.getElementById('place-copy');
    var vCenter = document.getElementById('place-center');
    var vGmaps = document.getElementById('place-gmaps');

    var viewer = {
        map: null, placeMarker: null, meMarker: null, line: null,
        point: null, token: 0, needFit: false
    };

    function ensureViewerMap() {
        if (viewer.map) return;

        viewer.map = L.map('place-map', { zoomControl: false, attributionControl: true })
            .setView(DEFAULT_CENTER, 13);

        L.control.zoom({ position: 'topright' }).addTo(viewer.map);
        L.tileLayer(TILE_URL, TILE_OPTS).addTo(viewer.map);
    }

    function clearViewerLine() {
        if (viewer.line) {
            viewer.map.removeLayer(viewer.line);
            viewer.line = null;
        }
    }

    function drawViewer() {
        var v = viewer;
        if (!v.map || !v.point) return;

        var pt = v.point;
        var ll = [pt.lat, pt.lng];

        if (!v.placeMarker) {
            v.placeMarker = L.marker(ll, { icon: placeIcon(), keyboard: false }).addTo(v.map);
        } else {
            v.placeMarker.setLatLng(ll);
        }

        var m = getMe();

        if (!m) {
            startWatch();
            paintDist(vDist, { none: true });
            clearViewerLine();

            if (v.meMarker) { v.map.removeLayer(v.meMarker); v.meMarker = null; }
            if (v.needFit) v.map.setView(ll, 16);
            return;
        }

        if (!v.meMarker) {
            v.meMarker = L.marker([m.lat, m.lng], { icon: meIcon(), keyboard: false, interactive: false })
                .addTo(v.map);
        } else {
            v.meMarker.setLatLng([m.lat, m.lng]);
        }

        var token = ++v.token;
        vDist.className = 'pk-dist';
        vDist.textContent = 'Calcul de l\'itinéraire…';

        distanceInfo(pt).then(function (info) {
            if (token !== v.token || !v.point) return;

            paintDist(vDist, info);

            var pts = info.route
                ? info.route.coords
                : [[m.lat, m.lng], ll];

            var style = info.route
                ? { color: '#38bdf8', weight: 5, opacity: 0.92, dashArray: null, lineJoin: 'round', lineCap: 'round' }
                : { color: '#fbbf24', weight: 3, opacity: 0.9, dashArray: '8 10' };

            if (!v.line) {
                v.line = L.polyline(pts, Object.assign({ interactive: false }, style)).addTo(v.map);
            } else {
                v.line.setLatLngs(pts);
                v.line.setStyle(style);
            }

            if (v.needFit) {
                v.needFit = false;
                v.map.fitBounds(v.line.getBounds(), { padding: [50, 50], maxZoom: 17 });
            }
        });
    }

    function fitViewer() {
        var v = viewer;
        if (!v.map || !v.point) return;

        var m = getMe();
        var pts = [[v.point.lat, v.point.lng]];
        if (m) pts.push([m.lat, m.lng]);
        if (v.line) pts = pts.concat(v.line.getLatLngs().map(function (p) { return [p.lat, p.lng]; }));

        if (pts.length === 1) {
            v.map.setView(pts[0], 16);
        } else {
            v.map.fitBounds(L.latLngBounds(pts), { padding: [50, 50], maxZoom: 17 });
        }
    }

    function openViewer(pt) {
        var lat = Number(pt.lat);
        var lng = Number(pt.lng);
        if (!isFinite(lat) || !isFinite(lng)) return;

        viewer.point = {
            lat: lat,
            lng: lng,
            label: pt.label || 'Lieu',
            address: pt.address || ''
        };
        viewer.needFit = true;

        vName.textContent = viewer.point.label;
        vAddress.textContent = viewer.point.address;
        vAddress.hidden = !viewer.point.address;
        vCoords.textContent = lat.toFixed(5) + ', ' + lng.toFixed(5);
        vDist.className = 'pk-dist';
        vDist.textContent = 'Calcul de la distance…';
        vGmaps.href = 'https://www.google.com/maps/dir/?api=1&destination=' + lat + ',' + lng + '&travelmode=driving';

        AIZA.openModal('modal-place');
        startWatch();

        setTimeout(function () {
            ensureViewerMap();
            viewer.map.invalidateSize();
            clearViewerLine();
            drawViewer();
        }, 120);

        setTimeout(function () {
            if (viewer.map) viewer.map.invalidateSize();
        }, 650);
    }

    vCenter.addEventListener('click', fitViewer);

    vCopy.addEventListener('click', function () {
        if (!viewer.point) return;
        var text = viewer.point.lat.toFixed(6) + ', ' + viewer.point.lng.toFixed(6);

        if (navigator.clipboard && navigator.clipboard.writeText) {
            navigator.clipboard.writeText(text).then(function () {
                AIZA.toast('Coordonnées copiées.', 'success');
            }, function () {
                AIZA.toast(text);
            });
        } else {
            AIZA.toast(text);
        }
    });

    /* ============================================================
       SÉLECTEUR DE LIEU (recherche + carte)
       ============================================================ */
    var qEl = document.getElementById('picker-q');
    var resultsEl = document.getElementById('picker-results');
    var panel = document.getElementById('picker-panel');
    var nameEl = document.getElementById('picker-name');
    var addrEl = document.getElementById('picker-address');
    var distEl = document.getElementById('picker-dist');
    var coordsEl = document.getElementById('picker-coords');
    var viewBtn = document.getElementById('picker-view');
    var sendBtn = document.getElementById('picker-send');
    var hintEl = document.getElementById('picker-hint');
    var titleEl = document.getElementById('picker-title');

    var picker = {
        map: null, marker: null, meMarker: null,
        mode: 'view', onSelect: null, selected: null,
        seq: 0, timer: null, nameDirty: false
    };

    function ensurePickerMap() {
        if (picker.map) return;

        picker.map = L.map('picker-map', { zoomControl: false, attributionControl: true })
            .setView(DEFAULT_CENTER, 13);

        L.control.zoom({ position: 'topright' }).addTo(picker.map);
        L.tileLayer(TILE_URL, TILE_OPTS).addTo(picker.map);

        picker.map.on('click', function (e) {
            var p = { lat: e.latlng.lat, lng: e.latlng.lng, label: 'Lieu choisi', address: '' };
            selectPlace(p, false);
            reverseGeocode();
        });
    }

    function updatePickerMe() {
        if (!picker.map) return;
        var m = getMe();
        if (!m) return;

        if (!picker.meMarker) {
            picker.meMarker = L.marker([m.lat, m.lng], { icon: meIcon(), keyboard: false, interactive: false })
                .addTo(picker.map);
        } else {
            picker.meMarker.setLatLng([m.lat, m.lng]);
        }
    }

    function refreshPickerDistance() {
        var sel = picker.selected;
        if (!sel) return;

        distEl.className = 'pk-dist';
        distEl.textContent = 'Calcul de la distance…';

        distanceInfo(sel).then(function (info) {
            if (picker.selected !== sel) return;
            paintDist(distEl, info);
        });
    }

    function selectPlace(p, fly) {
        picker.selected = { lat: p.lat, lng: p.lng, label: p.label || '', address: p.address || '' };
        picker.nameDirty = false;

        nameEl.value = picker.selected.label;
        addrEl.textContent = picker.selected.address;
        coordsEl.textContent = p.lat.toFixed(5) + ', ' + p.lng.toFixed(5);

        panel.hidden = false;
        hintEl.hidden = true;
        resultsEl.hidden = true;

        if (!picker.marker) {
            picker.marker = L.marker([p.lat, p.lng], { icon: placeIcon(), keyboard: false }).addTo(picker.map);
        } else {
            picker.marker.setLatLng([p.lat, p.lng]);
        }

        if (fly) {
            picker.map.flyTo([p.lat, p.lng], Math.max(picker.map.getZoom(), 16), { duration: 0.8 });
        }

        refreshPickerDistance();
    }

    function reverseGeocode() {
        var sel = picker.selected;
        if (!sel || !reverseUrl) return;

        getJson(reverseUrl + '?lat=' + sel.lat + '&lng=' + sel.lng).then(function (r) {
            if (picker.selected !== sel || !r.ok) return;

            if (r.data.name && !picker.nameDirty) {
                sel.label = r.data.name;
                nameEl.value = r.data.name;
            }

            if (r.data.address) {
                sel.address = r.data.address;
                addrEl.textContent = r.data.address;
            }
        });
    }

    function renderResults(list) {
        resultsEl.innerHTML = '';
        resultsEl.hidden = false;

        if (!list.length) {
            resultsEl.appendChild(el('li', 'pk-empty', 'Aucun résultat. Essayez un autre nom ou touchez la carte.'));
            return;
        }

        list.forEach(function (r) {
            var li = el('li');
            var b = el('button', 'pk-result');
            b.type = 'button';

            var ico = document.createElement('i');
            ico.className = 'fa-solid fa-location-dot';
            b.appendChild(ico);

            var box = el('span');
            box.appendChild(el('strong', '', r.name));
            box.appendChild(el('small', '', r.address));
            b.appendChild(box);

            b.addEventListener('click', function () {
                selectPlace({ lat: r.lat, lng: r.lng, label: r.name, address: r.address }, true);
            });

            li.appendChild(b);
            resultsEl.appendChild(li);
        });
    }

    async function runSearch() {
        var q = qEl.value.trim();

        if (q.length < 3) {
            resultsEl.hidden = true;
            return;
        }

        var seq = ++picker.seq;
        var m = getMe();
        var url = searchUrl + '?q=' + encodeURIComponent(q) +
            (m ? '&lat=' + m.lat + '&lng=' + m.lng : '');

        resultsEl.innerHTML = '';
        resultsEl.hidden = false;
        resultsEl.appendChild(el('li', 'pk-empty', 'Recherche…'));

        var r = await getJson(url);
        if (seq !== picker.seq) return;

        if (!r.ok) {
            resultsEl.innerHTML = '';
            resultsEl.appendChild(el('li', 'pk-empty', r.data.message || 'Recherche impossible. Réessayez.'));
            return;
        }

        renderResults(r.data.results || []);
    }

    qEl.addEventListener('input', function () {
        clearTimeout(picker.timer);
        picker.timer = setTimeout(runSearch, 450);
    });

    qEl.addEventListener('keydown', function (e) {
        if (e.key === 'Enter') {
            e.preventDefault();
            clearTimeout(picker.timer);
            runSearch();
        }
    });

    nameEl.addEventListener('input', function () {
        picker.nameDirty = true;
    });

    function currentPlace() {
        var sel = picker.selected;
        if (!sel) return null;

        return {
            lat: sel.lat,
            lng: sel.lng,
            label: nameEl.value.trim() || sel.label || 'Lieu partagé',
            address: sel.address || ''
        };
    }

    viewBtn.addEventListener('click', function () {
        var p = currentPlace();
        if (p) openViewer(p);
    });

    sendBtn.addEventListener('click', function () {
        var p = currentPlace();
        if (!p) return;

        var cb = picker.onSelect;
        AIZA.closeModal('modal-picker');
        if (cb) cb(p);
    });

    function openPicker(opts) {
        opts = opts || {};

        picker.mode = opts.mode === 'send' ? 'send' : 'view';
        picker.onSelect = opts.onSelect || null;
        picker.selected = null;
        picker.seq++;

        titleEl.textContent = picker.mode === 'send' ? 'Envoyer un lieu' : 'Chercher un lieu';
        sendBtn.hidden = picker.mode !== 'send';

        qEl.value = '';
        resultsEl.hidden = true;
        resultsEl.innerHTML = '';
        panel.hidden = true;
        hintEl.hidden = false;

        AIZA.openModal('modal-picker');
        startWatch();

        setTimeout(function () {
            ensurePickerMap();
            picker.map.invalidateSize();

            if (picker.marker) {
                picker.map.removeLayer(picker.marker);
                picker.marker = null;
            }

            var m = getMe();
            picker.map.setView(m ? [m.lat, m.lng] : DEFAULT_CENTER, m ? 15 : 13);
            updatePickerMe();
        }, 120);

        setTimeout(function () {
            if (picker.map) picker.map.invalidateSize();
        }, 650);
    }

    document.addEventListener('click', function (e) {
        var opener = e.target.closest('[data-places-open]');
        if (opener) {
            e.preventDefault();
            openPicker({ mode: 'view' });
        }
    });

    /* ---------------- Ma position mise à jour ---------------- */
    var redrawTimer = null;

    document.addEventListener('aiza:me', function () {
        if (viewerModal.classList.contains('is-open')) {
            clearTimeout(redrawTimer);
            redrawTimer = setTimeout(drawViewer, 1500);
        }

        if (pickerModal.classList.contains('is-open')) {
            updatePickerMe();
            if (picker.selected) refreshPickerDistance();
        }
    });

    /* ---------------- API publique ---------------- */
    AIZA.getMe = getMe;
    AIZA.requestMe = requestMe;
    AIZA.route = route;
    AIZA.distanceInfo = distanceInfo;
    AIZA.fmtDistance = fmtDistance;
    AIZA.fmtDuration = fmtDuration;
    AIZA.placeIcon = placeIcon;
    AIZA.tile = { url: TILE_URL, options: TILE_OPTS };
    AIZA.places = { view: openViewer, pick: openPicker };
})();