(function () {
    'use strict';

    var AIZA = window.AIZA;
    var form = document.querySelector('form[data-profile]');
    if (!form) return;

    var busy = false;

    form.addEventListener('submit', async function (e) {
        e.preventDefault();
        if (busy) return;

        busy = true;
        var r = await AIZA.submitForm(form);
        busy = false;

        if (!r.ok) return;

        var d = r.data;

        // Mise à jour de l'interface sans recharger la page
        document.querySelectorAll('[data-user-pseudo]').forEach(function (el) {
            el.textContent = d.pseudo;
        });

        document.querySelectorAll('[data-user-avatar]').forEach(function (el) {
            el.innerHTML = AIZA.avatarHtml(d.avatar_url, d.initial);
        });

        var file = form.querySelector('input[type="file"]');
        if (file) file.value = '';

        document.dispatchEvent(new CustomEvent('aiza:user-updated', { detail: d }));

        AIZA.toast(d.message || 'Profil mis à jour.', 'success');
        AIZA.closeModal('modal-profile');
    });
})();