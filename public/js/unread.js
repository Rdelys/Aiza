(function () {
    'use strict';

    var AIZA = window.AIZA;
    var badge = document.getElementById('messages-count');
    if (!badge || !AIZA) return;

    var url = badge.getAttribute('data-url');
    var previous = parseInt(badge.textContent, 10) || 0;

    async function poll() {
        if (document.hidden) return;

        try {
            var res = await fetch(url, {
                headers: { 'Accept': 'application/json', 'X-Requested-With': 'XMLHttpRequest' },
                credentials: 'same-origin'
            });

            if (res.status === 401) { window.location.reload(); return; }
            if (!res.ok) return;

            var data = await res.json();
            var n = data.count || 0;

            badge.textContent = n > 99 ? '99+' : n;
            badge.hidden = !n;

            if (n > previous) AIZA.toast('Nouveau message.', 'success');
            previous = n;
        } catch (e) { /* réseau indisponible : on réessaiera */ }
    }

    setInterval(poll, 10000);
})();