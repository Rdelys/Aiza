(function () {
    'use strict';

    var AIZA = window.AIZA;
    var modal = document.getElementById('modal-friends');
    if (!modal) return;

    var base = AIZA.routes.friends;

    var mapApi = AIZA.mapApi || {
        setFriends: function () {},
        focusFriend: function () { return false; },
        toggleDistance: function () { return false; },
        isDistanceOn: function () { return false; },
        hasMe: function () { return false; },
        distances: function () { return {}; }
    };

    var listFriends = document.getElementById('friends-list');
    var listShare = document.getElementById('share-list');
    var listIncoming = document.getElementById('incoming-list');
    var listOutgoing = document.getElementById('outgoing-list');
    var listResults = document.getElementById('results-list');
    var shareState = document.getElementById('share-state');
    var btnAll = document.getElementById('share-all');
    var btnNone = document.getElementById('share-none');
    var searchInput = document.getElementById('friends-q');
    var searchHint = document.getElementById('friends-hint');
    var tabBadge = document.getElementById('tab-requests-count');
    var menuBadge = document.getElementById('friends-count');
    var tabs = modal.querySelectorAll('[data-tab]');
    var panels = modal.querySelectorAll('[data-panel]');

    var state = { friends: [], incoming: [], outgoing: [] };
    var lastPending = null;
    var searchTimer = null;
    var masterOn = !!(AIZA.user && AIZA.user.sharing);

    /* ---------------- Outils DOM ---------------- */
    function el(tag, cls, text) {
        var n = document.createElement(tag);
        if (cls) n.className = cls;
        if (text !== undefined) n.textContent = text;
        return n;
    }

    function icon(cls) {
        var i = document.createElement('i');
        i.className = 'fa-solid ' + cls;
        return i;
    }

    function avatar(u) {
        var box = el('span', 'av');

        function letter() {
            box.innerHTML = '';
            box.appendChild(el('b', '', u.initial || '?'));
        }

        if (u.avatar) {
            var img = new Image();
            img.alt = '';
            img.onerror = letter;
            img.src = u.avatar;
            box.appendChild(img);
        } else {
            letter();
        }

        return box;
    }

    function iconBtn(iconCls, label, onClick, extra) {
        var b = el('button', 'icon-btn' + (extra ? ' ' + extra : ''));
        b.type = 'button';
        b.title = label;
        b.setAttribute('aria-label', label);
        b.appendChild(icon(iconCls));
        b.addEventListener('click', onClick);
        return b;
    }

    function textBtn(label, onClick) {
        var b = el('button', 'btn btn--primary btn--small');
        b.type = 'button';
        b.appendChild(el('span', '', label));
        b.addEventListener('click', onClick);
        return b;
    }

    function emptyItem(iconCls, title, text) {
        var li = el('li', 'fr-empty');
        li.appendChild(icon(iconCls));
        li.appendChild(el('strong', '', title));
        li.appendChild(document.createElement('br'));
        li.appendChild(el('span', '', text));
        return li;
    }

    function row(user, subText, subCls) {
        var li = el('li', 'fr-item');
        li.appendChild(avatar(user));

        var info = el('div', 'fr-info');
        info.appendChild(el('strong', '', user.pseudo));
        if (subText) info.appendChild(el('small', 'fr-sub ' + (subCls || ''), subText));
        li.appendChild(info);

        return { li: li, info: info };
    }

    /* ---------------- Réseau ---------------- */
    async function get(url) {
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

    async function act(url, body) {
        var r = await AIZA.post(url, body || {});

        if (r.ok) {
            AIZA.toast(r.data.message || 'C\'est fait.', 'success');
            await load();
            return true;
        }

        AIZA.toast(r.data.message || 'Action impossible.', 'error');
        return false;
    }

    /* ---------------- Pastilles ---------------- */
    function setPending(n) {
        [tabBadge, menuBadge].forEach(function (b) {
            if (!b) return;
            b.textContent = n;
            b.hidden = !n;
        });
    }

    /* ---------------- Distances ---------------- */
    function applyDistances(texts) {
        texts = texts || {};
        document.querySelectorAll('[data-dist]').forEach(function (n) {
            var t = texts[n.getAttribute('data-dist')];
            n.textContent = t ? 'Distance : ' + t : '';
        });
    }

    document.addEventListener('aiza:distances', function (e) {
        applyDistances(e.detail);
    });

    /* ---------------- Compteur de partage ---------------- */
    function shareCount() {
        return state.friends.filter(function (f) { return f.i_share; }).length;
    }

    function broadcastShareCount() {
        document.dispatchEvent(new CustomEvent('aiza:share-count', { detail: shareCount() }));
    }

    function renderShareState() {
        var n = shareCount();
        var plural = n > 1 ? 's' : '';
        var msg = '';

        if (state.friends.length) {
            if (!masterOn) {
                msg = 'Le partage est désactivé : personne ne voit votre position pour l\'instant. '
                    + 'Activez-le avec l\'interrupteur de la carte.';
            } else if (n === 0) {
                msg = 'Personne ne voit votre position. Activez un ami ci-dessous.';
            } else {
                msg = 'Votre position est visible par ' + n + ' ami' + plural + '.';
            }
        }

        shareState.textContent = msg;
        shareState.hidden = !msg;
        shareState.className = 'fr-share-state' + (masterOn && n > 0 ? ' is-on' : '');
    }

    document.addEventListener('aiza:sharing', function (e) {
        masterOn = !!e.detail;
        renderShareState();
    });

    /* ---------------- Rendus ---------------- */
    function renderFriends() {
        listFriends.innerHTML = '';

        if (!state.friends.length) {
            listFriends.appendChild(emptyItem(
                'fa-user-group',
                'Aucun ami pour le moment',
                'Cherchez un pseudo dans l\'onglet « Ajouter ».'
            ));
            return;
        }

        state.friends.forEach(function (f) {
            var sub = f.sharing
                ? 'Partage sa position · ' + AIZA.ago(f.position && f.position.updated_at)
                : 'Ne partage pas sa position avec vous';

            var r = row(f, sub, f.sharing ? 'is-live' : '');

            if (f.sharing) {
                var dist = el('span', 'fr-dist');
                dist.setAttribute('data-dist', f.id);
                r.info.appendChild(dist);
            }

            var actions = el('div', 'fr-actions');

            if (f.sharing) {
                actions.appendChild(iconBtn('fa-location-dot', 'Voir sur la carte', function () {
                    AIZA.closeModal('modal-friends');
                    setTimeout(function () { mapApi.focusFriend(f.id); }, 380);
                }));

                var dBtn = iconBtn(
                    'fa-ruler-horizontal',
                    'Afficher la distance',
                    function () {
                        var on = mapApi.toggleDistance(f.id);
                        dBtn.classList.toggle('is-active', on);
                        if (on && !mapApi.hasMe()) {
                            AIZA.toast('Votre position n\'est pas encore disponible.', 'error');
                        }
                    },
                    mapApi.isDistanceOn(f.id) ? 'is-active' : ''
                );
                actions.appendChild(dBtn);
            }

            actions.appendChild(iconBtn('fa-user-minus', 'Retirer de mes amis', function () {
                if (window.confirm('Retirer ' + f.pseudo + ' de vos amis ?')) {
                    act(base + '/' + f.friendship_id + '/supprimer');
                }
            }, 'icon-btn--danger'));

            r.li.appendChild(actions);
            listFriends.appendChild(r.li);
        });

        applyDistances(mapApi.distances());
    }

    function renderShare() {
        listShare.innerHTML = '';

        if (!state.friends.length) {
            btnAll.disabled = true;
            btnNone.disabled = true;
            listShare.appendChild(emptyItem(
                'fa-user-group',
                'Aucun ami',
                'Ajoutez des amis pour choisir avec qui partager votre position.'
            ));
            renderShareState();
            return;
        }

        btnAll.disabled = false;
        btnNone.disabled = false;

        state.friends.forEach(function (f) {
            var r = row(
                f,
                f.i_share ? 'Voit votre position' : 'Ne voit pas votre position',
                f.i_share ? 'is-live' : ''
            );
            var sub = r.info.querySelector('.fr-sub');

            var label = el('label', 'switch');
            var input = document.createElement('input');
            input.type = 'checkbox';
            input.checked = !!f.i_share;
            input.setAttribute('aria-label', 'Partager ma position avec ' + f.pseudo);

            var track = el('span', 'switch__track');
            track.appendChild(el('span', 'switch__thumb'));

            label.appendChild(input);
            label.appendChild(track);

            input.addEventListener('change', async function () {
                var value = input.checked;
                input.disabled = true;

                var res = await AIZA.post(base + '/' + f.friendship_id + '/partage', { share: value });
                input.disabled = false;

                if (!res.ok) {
                    input.checked = !value;
                    AIZA.toast(res.data.message || 'Action impossible.', 'error');
                    return;
                }

                f.i_share = value;
                sub.textContent = value ? 'Voit votre position' : 'Ne voit pas votre position';
                sub.className = 'fr-sub ' + (value ? 'is-live' : '');

                broadcastShareCount();
                renderShareState();

                AIZA.toast(
                    value
                        ? 'Position partagée avec ' + f.pseudo + '.'
                        : 'Vous ne partagez plus avec ' + f.pseudo + '.',
                    'success'
                );
            });

            var actions = el('div', 'fr-actions');
            actions.appendChild(label);
            r.li.appendChild(actions);
            listShare.appendChild(r.li);
        });

        renderShareState();
    }

    function renderRequests() {
        listIncoming.innerHTML = '';
        listOutgoing.innerHTML = '';

        if (!state.incoming.length) {
            listIncoming.appendChild(emptyItem('fa-inbox', 'Aucune demande reçue', 'Les demandes d\'amis apparaîtront ici.'));
        }

        state.incoming.forEach(function (u) {
            var r = row(u, 'Souhaite devenir votre ami(e)');
            var actions = el('div', 'fr-actions');

            actions.appendChild(iconBtn('fa-check', 'Accepter', function () {
                act(base + '/' + u.friendship_id + '/accepter');
            }, 'icon-btn--ok'));

            actions.appendChild(iconBtn('fa-xmark', 'Refuser', function () {
                act(base + '/' + u.friendship_id + '/supprimer');
            }, 'icon-btn--danger'));

            r.li.appendChild(actions);
            listIncoming.appendChild(r.li);
        });

        if (!state.outgoing.length) {
            listOutgoing.appendChild(emptyItem('fa-paper-plane', 'Aucune demande envoyée', 'Ajoutez quelqu\'un depuis l\'onglet « Ajouter ».'));
        }

        state.outgoing.forEach(function (u) {
            var r = row(u, 'En attente de réponse');
            var actions = el('div', 'fr-actions');

            actions.appendChild(iconBtn('fa-ban', 'Annuler la demande', function () {
                act(base + '/' + u.friendship_id + '/supprimer');
            }, 'icon-btn--danger'));

            r.li.appendChild(actions);
            listOutgoing.appendChild(r.li);
        });
    }

    function renderResults(results) {
        listResults.innerHTML = '';

        if (!results.length) {
            listResults.appendChild(emptyItem('fa-user-slash', 'Aucun résultat', 'Vérifiez l\'orthographe du pseudo.'));
            return;
        }

        results.forEach(function (u) {
            var r = row(u, '');
            var actions = el('div', 'fr-actions');

            if (u.status === 'friends') {
                actions.appendChild(el('span', 'fr-chip', 'Déjà ami(e)'));
            } else if (u.status === 'pending_out') {
                actions.appendChild(el('span', 'fr-chip', 'Demande envoyée'));
            } else if (u.status === 'pending_in') {
                actions.appendChild(textBtn('Accepter', async function () {
                    if (await act(base + '/' + u.friendship_id + '/accepter')) runSearch(searchInput.value.trim());
                }));
            } else {
                actions.appendChild(textBtn('Ajouter', async function () {
                    if (await act(base + '/demande', { user_id: u.id })) runSearch(searchInput.value.trim());
                }));
            }

            r.li.appendChild(actions);
            listResults.appendChild(r.li);
        });
    }

    /* ---------------- Chargement ---------------- */
    async function load() {
        var r = await get(base);

        if (r.status === 401) { window.location.reload(); return; }
        if (!r.ok) return;

        state = {
            friends: r.data.friends || [],
            incoming: r.data.incoming || [],
            outgoing: r.data.outgoing || []
        };

        lastPending = state.incoming.length;
        setPending(lastPending);

        renderFriends();
        renderShare();
        renderRequests();
        broadcastShareCount();

        // Garde la carte cohérente avec la liste
        mapApi.setFriends(state.friends.filter(function (f) { return f.sharing; }));
    }

    /* ---------------- Partage : tous / personne ---------------- */
    async function bulkShare(value) {
        btnAll.disabled = true;
        btnNone.disabled = true;

        var r = await AIZA.post(base + '/partage-tous', { share: value });

        if (r.ok) {
            AIZA.toast(r.data.message || 'C\'est fait.', 'success');
            await load();
        } else {
            AIZA.toast(r.data.message || 'Action impossible.', 'error');
            btnAll.disabled = false;
            btnNone.disabled = false;
        }
    }

    btnAll.addEventListener('click', function () {
        if (!state.friends.length) return;
        if (window.confirm('Partager votre position avec tous vos amis ?')) bulkShare(true);
    });

    btnNone.addEventListener('click', function () {
        if (!state.friends.length) return;
        if (window.confirm('Retirer tout le monde ? Plus aucun ami ne verra votre position.')) bulkShare(false);
    });

    /* ---------------- Recherche ---------------- */
    async function runSearch(q) {
        if (q.length < 2) {
            listResults.innerHTML = '';
            searchHint.hidden = false;
            return;
        }

        searchHint.hidden = true;

        var r = await get(base + '/recherche?q=' + encodeURIComponent(q));
        if (searchInput.value.trim() !== q) return; // une saisie plus récente existe

        if (!r.ok) {
            listResults.innerHTML = '';
            listResults.appendChild(emptyItem('fa-triangle-exclamation', 'Recherche impossible', 'Réessayez dans un instant.'));
            return;
        }

        renderResults(r.data.results || []);
    }

    searchInput.addEventListener('input', function () {
        clearTimeout(searchTimer);
        var q = searchInput.value.trim();
        searchTimer = setTimeout(function () { runSearch(q); }, 300);
    });

    /* ---------------- Onglets ---------------- */
    function showTab(name) {
        tabs.forEach(function (t) {
            t.classList.toggle('is-active', t.getAttribute('data-tab') === name);
        });
        panels.forEach(function (p) {
            p.classList.toggle('is-active', p.getAttribute('data-panel') === name);
        });

        if (name === 'add') {
            setTimeout(function () { searchInput.focus({ preventScroll: true }); }, 200);
        }
    }

    tabs.forEach(function (t) {
        t.addEventListener('click', function () { showTab(t.getAttribute('data-tab')); });
    });

    document.addEventListener('click', function (e) {
        var opener = e.target.closest('[data-open="modal-friends"]');
        if (opener) {
            showTab(opener.getAttribute('data-tab-target') || 'friends');
            load();
        }
    });

    /* ---------------- Mise à jour régulière des positions ---------------- */
    async function poll() {
        if (document.hidden) return;

        var r = await get(base + '/positions');

        if (r.status === 401) { window.location.reload(); return; }
        if (!r.ok) return;

        mapApi.setFriends(r.data.friends || []);

        var pending = r.data.pending || 0;
        setPending(pending);

        if (lastPending !== null && pending > lastPending) {
            AIZA.toast('Nouvelle demande d\'ami reçue.', 'success');
        }

        if (pending !== lastPending && modal.classList.contains('is-open')) {
            load();
        }

        lastPending = pending;
    }

    setInterval(poll, 8000);
    poll();
})();