(function () {
    'use strict';

    var AIZA = window.AIZA;
    var root = document.getElementById('msg');
    if (!root || !AIZA || !AIZA.messages) return;

    var base = AIZA.messages.base;

    var listEl = document.getElementById('msg-convs');
    var filterEl = document.getElementById('msg-filter');
    var emptyEl = document.getElementById('msg-empty');
    var threadEl = document.getElementById('msg-thread');
    var itemsEl = document.getElementById('msg-items');
    var scrollEl = document.getElementById('msg-scroll');
    var chatAv = document.getElementById('chat-av');
    var chatName = document.getElementById('chat-name');
    var backBtn = document.getElementById('msg-back-list');
    var form = document.getElementById('msg-form');
    var input = document.getElementById('msg-input');
    var sendBtn = document.getElementById('msg-send');
    var plusBtn = document.getElementById('msg-plus');
    var attachEl = document.getElementById('msg-attach');
    var attachPosition = document.getElementById('attach-position');
    var attachPlace = document.getElementById('attach-place');

    var convs = [];
    var currentId = null;
    var lastId = 0;
    var shown = {};      // id -> true
    var ticks = [];      // [{ id, el }] mes messages (coches de lecture)
    var cards = [];      // [{ el, pt }] cartes de lieu (distances)
    var lastDay = '';
    var filter = '';
    var sending = false;
    var loading = false;
    var lastCardRefresh = 0;

    var COARSE = window.matchMedia('(pointer: coarse)').matches;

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

    /* ---------------- Dates ---------------- */
    function fmtTime(iso) {
        return new Date(iso).toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' });
    }

    function dayLabel(iso) {
        var d = new Date(iso);
        var today = new Date();
        var yest = new Date();
        yest.setDate(today.getDate() - 1);

        if (d.toDateString() === today.toDateString()) return 'Aujourd\'hui';
        if (d.toDateString() === yest.toDateString()) return 'Hier';

        return d.toLocaleDateString('fr-FR', { weekday: 'long', day: 'numeric', month: 'long' });
    }

    function listTime(iso) {
        var d = new Date(iso);
        if (d.toDateString() === new Date().toDateString()) return fmtTime(iso);
        return d.toLocaleDateString('fr-FR', { day: '2-digit', month: '2-digit' });
    }

    function findConv(id) {
        for (var i = 0; i < convs.length; i++) {
            if (convs[i].id === id) return convs[i];
        }
        return null;
    }

    /* ============================================================
       LISTE DES CONVERSATIONS
       ============================================================ */
    function noneBlock(iconCls, title, text, withLink) {
        var li = el('li', 'msg-none');
        li.appendChild(icon(iconCls));
        li.appendChild(el('strong', '', title));
        li.appendChild(el('span', '', text));

        if (withLink) {
            var a = el('a', '', 'Retour à la carte');
            a.href = '/';
            li.appendChild(document.createElement('br'));
            li.appendChild(a);
        }

        return li;
    }

    function preview(c) {
        var span = el('span', 'msg-conv__last');
        var last = c.last;

        if (!last) {
            span.textContent = 'Démarrer la conversation';
            return span;
        }

        if (last.type === 'text') {
            span.textContent = (last.mine ? 'Vous : ' : '') + (last.body || '');
        } else if (last.type === 'position') {
            span.appendChild(icon('fa-location-crosshairs'));
            span.appendChild(document.createTextNode(last.mine ? 'Vous avez partagé votre position' : 'Position partagée'));
        } else {
            span.appendChild(icon('fa-location-dot'));
            span.appendChild(document.createTextNode(last.label || 'Lieu partagé'));
        }

        return span;
    }

    function renderList() {
        listEl.innerHTML = '';

        if (!convs.length) {
            listEl.appendChild(noneBlock(
                'fa-user-group',
                'Aucun ami pour le moment',
                'Ajoutez des amis depuis la carte pour commencer à discuter.',
                true
            ));
            return;
        }

        var q = filter.trim().toLowerCase();
        var visible = convs.filter(function (c) {
            return !q || c.pseudo.toLowerCase().indexOf(q) !== -1;
        });

        if (!visible.length) {
            listEl.appendChild(noneBlock('fa-user-slash', 'Aucun résultat', 'Vérifiez l\'orthographe du pseudo.'));
            return;
        }

        visible.forEach(function (c) {
            var li = el('li');
            var b = el(
                'button',
                'msg-conv' + (c.id === currentId ? ' is-active' : '') + (c.unread ? ' has-unread' : '')
            );
            b.type = 'button';
            b.appendChild(avatar(c));

            var main = el('div', 'msg-conv__main');

            var top = el('div', 'msg-conv__top');
            top.appendChild(el('span', 'msg-conv__name', c.pseudo));
            top.appendChild(el('span', 'msg-conv__time', c.last ? listTime(c.last.created_at) : ''));
            main.appendChild(top);

            var bottom = el('div', 'msg-conv__bottom');
            bottom.appendChild(preview(c));
            if (c.unread) {
                bottom.appendChild(el('em', 'msg-conv__badge', c.unread > 99 ? '99+' : String(c.unread)));
            }
            main.appendChild(bottom);

            b.appendChild(main);
            b.addEventListener('click', function () { openConversation(c.id); });

            li.appendChild(b);
            listEl.appendChild(li);
        });
    }

    async function loadConversations() {
        var r = await get(base + '/conversations');

        if (r.status === 401) { window.location.reload(); return; }
        if (!r.ok) return;

        convs = r.data.conversations || [];

        if (currentId) {
            var cur = findConv(currentId);
            if (cur) cur.unread = 0;
        }

        renderList();
    }

    filterEl.addEventListener('input', function () {
        filter = filterEl.value;
        renderList();
    });

    /* ============================================================
       CARTES DE LIEU
       ============================================================ */
    var observer = null;

    if ('IntersectionObserver' in window) {
        observer = new IntersectionObserver(function (entries) {
            entries.forEach(function (en) {
                if (!en.isIntersecting) return;
                observer.unobserve(en.target);
                if (en.target._init) en.target._init();
            });
        }, { root: scrollEl, rootMargin: '250px' });
    }

    function fillDistance(node, pt) {
        AIZA.distanceInfo(pt).then(function (info) {
            node.classList.remove('is-road', 'is-direct');

            if (info.none) {
                node.textContent = 'Activez la localisation pour voir la distance';
                return;
            }

            node.textContent = info.road ? info.text + ' par la route' : info.text;
            node.classList.add(info.road ? 'is-road' : 'is-direct');
        });
    }

    function miniMap(box, pt) {
        try {
            var mm = L.map(box, {
                zoomControl: false,
                attributionControl: false,
                dragging: false,
                touchZoom: false,
                doubleClickZoom: false,
                scrollWheelZoom: false,
                boxZoom: false,
                keyboard: false,
                tap: false
            }).setView([pt.lat, pt.lng], 15);

            L.tileLayer(AIZA.tile.url, { maxZoom: 19 }).addTo(mm);
            L.marker([pt.lat, pt.lng], { icon: AIZA.placeIcon(), interactive: false, keyboard: false }).addTo(mm);
        } catch (e) { /* carte indisponible : la carte reste cliquable */ }
    }

    function buildCard(m, friend) {
        var pt = {
            lat: m.lat,
            lng: m.lng,
            label: m.type === 'place'
                ? (m.label || 'Lieu partagé')
                : (m.mine ? 'Ma position' : 'Position de ' + friend.pseudo),
            address: m.type === 'place' ? (m.address || '') : ''
        };

        var card = el('button', 'loc-card');
        card.type = 'button';
        card.setAttribute('aria-label', 'Voir ' + pt.label + ' sur la carte');

        var mapBox = el('div', 'loc-card__map');
        card.appendChild(mapBox);

        var body = el('div', 'loc-card__body');

        var title = el('strong', 'loc-card__title');
        title.appendChild(icon(m.type === 'place' ? 'fa-location-dot' : 'fa-location-crosshairs'));
        title.appendChild(document.createTextNode(pt.label));
        body.appendChild(title);

        var sub = m.type === 'place'
            ? pt.address
            : 'Position partagée à ' + fmtTime(m.created_at);
        if (sub) body.appendChild(el('span', 'loc-card__sub', sub));

        var dist = el('span', 'loc-card__dist', 'Calcul de la distance…');
        body.appendChild(dist);

        var cta = el('span', 'loc-card__cta');
        cta.appendChild(document.createTextNode('Voir sur la carte '));
        cta.appendChild(icon('fa-arrow-right'));
        body.appendChild(cta);

        card.appendChild(body);

        card._init = function () {
            miniMap(mapBox, pt);
            fillDistance(dist, pt);
            cards.push({ el: dist, pt: pt });
        };

        if (observer) observer.observe(card);
        else setTimeout(card._init, 60);

        card.addEventListener('click', function () {
            AIZA.places.view(pt);
        });

        return card;
    }

    document.addEventListener('aiza:me', function () {
        if (Date.now() - lastCardRefresh < 20000) return;
        lastCardRefresh = Date.now();

        cards.forEach(function (c) { fillDistance(c.el, c.pt); });
    });

    /* ============================================================
       CONVERSATION
       ============================================================ */
    function nearBottom() {
        return scrollEl.scrollHeight - scrollEl.scrollTop - scrollEl.clientHeight < 140;
    }

    function scrollToBottom() {
        scrollEl.scrollTop = scrollEl.scrollHeight;
    }

    function buildMessage(m, friend) {
        var li = el('li', 'msg-row ' + (m.mine ? 'is-mine' : 'is-theirs'));
        var bub = el('div', 'msg-bub' + (m.type !== 'text' ? ' msg-bub--card' : ''));

        if (m.type === 'text') {
            bub.appendChild(el('span', 'msg-text', m.body || ''));
        } else {
            bub.appendChild(buildCard(m, friend));
        }

        li.appendChild(bub);

        var meta = el('span', 'msg-meta');
        meta.appendChild(el('span', '', fmtTime(m.created_at)));

        if (m.mine) {
            var tick = icon('fa-check');
            meta.appendChild(tick);
            ticks.push({ id: m.id, el: tick });
        }

        li.appendChild(meta);
        return li;
    }

    function appendMessages(list, forceScroll) {
        var friend = findConv(currentId);
        if (!friend || !list.length) return;

        var stick = forceScroll || nearBottom();

        list.forEach(function (m) {
            if (shown[m.id]) return;
            shown[m.id] = true;
            lastId = Math.max(lastId, m.id);

            var day = new Date(m.created_at).toDateString();
            if (day !== lastDay) {
                lastDay = day;
                itemsEl.appendChild(el('li', 'msg-day', dayLabel(m.created_at)));
            }

            itemsEl.appendChild(buildMessage(m, friend));
        });

        if (stick) scrollToBottom();
    }

    function updateTicks(readMax) {
        if (!readMax) return;

        ticks.forEach(function (t) {
            if (t.id <= readMax && !t.el.classList.contains('is-read')) {
                t.el.className = 'fa-solid fa-check-double is-read';
            }
        });
    }

    async function loadThread(initial) {
        if (!currentId || loading) return;
        loading = true;

        var id = currentId;
        var r = await get(base + '/' + id + (lastId && !initial ? '?after=' + lastId : ''));
        loading = false;

        if (id !== currentId) return;

        if (r.status === 401) { window.location.reload(); return; }

        if (r.status === 403 || r.status === 404) {
            AIZA.toast('Conversation indisponible.', 'error');
            closeConversation();
            loadConversations();
            return;
        }

        if (!r.ok) return;

        appendMessages(r.data.messages || [], initial);
        updateTicks(r.data.read_max || 0);

        var conv = findConv(id);
        if (conv && conv.unread) {
            conv.unread = 0;
            renderList();
        }
    }

    function openConversation(id) {
        var conv = findConv(id);
        if (!conv) return;

        currentId = id;
        lastId = 0;
        shown = {};
        ticks = [];
        cards = [];
        lastDay = '';
        itemsEl.innerHTML = '';
        closeAttach();

        chatAv.innerHTML = '';
        chatAv.appendChild(avatar(conv));
        chatName.textContent = conv.pseudo;

        emptyEl.hidden = true;
        threadEl.hidden = false;
        root.setAttribute('data-view', 'chat');

        conv.unread = 0;
        renderList();
        loadThread(true);

        try { history.replaceState(null, '', '?avec=' + id); } catch (e) { /* ignoré */ }

        if (!COARSE) setTimeout(function () { input.focus(); }, 200);
    }

    function closeConversation() {
        currentId = null;
        threadEl.hidden = true;
        emptyEl.hidden = false;
        root.setAttribute('data-view', 'list');
        closeAttach();
        renderList();

        try { history.replaceState(null, '', location.pathname); } catch (e) { /* ignoré */ }
    }

    backBtn.addEventListener('click', closeConversation);

    /* ============================================================
       ENVOI
       ============================================================ */
    async function send(payload) {
        if (sending || !currentId) return false;
        sending = true;

        var id = currentId;
        var r = await AIZA.post(base + '/' + id, payload);
        sending = false;

        if (!r.ok) {
            AIZA.toast(r.data.message || 'Envoi impossible.', 'error');
            return false;
        }

        var item = r.data.item;

        if (id === currentId && item) {
            appendMessages([item], true);
        }

        var conv = findConv(id);
        if (conv && item) {
            conv.last = item;
            conv.last_at = item.created_at;
            convs.sort(function (a, b) {
                return String(b.last_at || '').localeCompare(String(a.last_at || '')) ||
                    a.pseudo.localeCompare(b.pseudo);
            });
            renderList();
        }

        return true;
    }

    function autosize() {
        input.style.height = 'auto';
        input.style.height = Math.min(input.scrollHeight, 120) + 'px';
        sendBtn.disabled = !input.value.trim();
    }

    input.addEventListener('input', autosize);

    input.addEventListener('keydown', function (e) {
        if (e.key === 'Enter' && !e.shiftKey && !COARSE) {
            e.preventDefault();
            form.requestSubmit ? form.requestSubmit() : form.dispatchEvent(new Event('submit', { cancelable: true }));
        }
    });

    form.addEventListener('submit', async function (e) {
        e.preventDefault();

        var text = input.value.trim();
        if (!text || sending) return;

        input.value = '';
        autosize();

        var ok = await send({ type: 'text', body: text });

        if (!ok) {
            input.value = text;
            autosize();
        } else if (!COARSE) {
            input.focus();
        }
    });

    /* ---------------- Pièces jointes ---------------- */
    function closeAttach() {
        attachEl.hidden = true;
        plusBtn.classList.remove('is-open');
        plusBtn.setAttribute('aria-expanded', 'false');
    }

    plusBtn.addEventListener('click', function () {
        var open = attachEl.hidden;
        attachEl.hidden = !open;
        plusBtn.classList.toggle('is-open', open);
        plusBtn.setAttribute('aria-expanded', open ? 'true' : 'false');
    });

    attachPosition.addEventListener('click', async function () {
        var conv = findConv(currentId);
        if (!conv) return;

        closeAttach();

        var pos = AIZA.getMe() || await AIZA.requestMe();

        if (!pos) {
            AIZA.toast('Position indisponible. Autorisez la localisation dans votre navigateur.', 'error');
            return;
        }

        if (!window.confirm('Envoyer votre position actuelle à ' + conv.pseudo + ' ?')) return;

        send({ type: 'position', lat: pos.lat, lng: pos.lng });
    });

    attachPlace.addEventListener('click', function () {
        closeAttach();

        AIZA.places.pick({
            mode: 'send',
            onSelect: function (p) {
                send({ type: 'place', lat: p.lat, lng: p.lng, label: p.label, address: p.address });
            }
        });
    });

    /* ============================================================
       ACTUALISATION RÉGULIÈRE
       ============================================================ */
    setInterval(function () {
        if (!document.hidden && currentId) loadThread(false);
    }, 4000);

    setInterval(function () {
        if (!document.hidden) loadConversations();
    }, 10000);

    document.addEventListener('visibilitychange', function () {
        if (document.hidden) return;
        loadConversations();
        if (currentId) loadThread(false);
    });

    /* ---------------- Démarrage ---------------- */
    (async function init() {
        await loadConversations();

        var wanted = parseInt(new URLSearchParams(window.location.search).get('avec'), 10);
        if (wanted && findConv(wanted)) openConversation(wanted);
    })();
})();