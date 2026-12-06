@extends('layouts.app')

@section('title', 'Messages — AIZA ?')

@push('styles')
    <link rel="stylesheet" href="{{ asset('css/messages.css') }}">
@endpush

@section('content')

    <main class="msg" id="msg" data-view="list">

        {{-- ============ Liste des conversations ============ --}}
        <aside class="msg-list" aria-label="Conversations">
            <header class="msg-list__head">
                <a href="{{ route('home') }}" class="msg-back" aria-label="Retour à la carte" title="Retour à la carte">
                    <i class="fa-solid fa-arrow-left"></i>
                </a>
                <h1>Messages</h1>
            </header>

            <div class="field__control msg-filter">
                <i class="fa-solid fa-magnifying-glass"></i>
                <input type="search" id="msg-filter" placeholder="Rechercher un ami"
                       autocomplete="off" maxlength="30" aria-label="Rechercher un ami">
            </div>

            <ul class="msg-convs" id="msg-convs"></ul>
        </aside>

        {{-- ============ Conversation ============ --}}
        <section class="msg-chat" aria-label="Conversation">

            <div class="msg-empty" id="msg-empty">
                <span class="msg-empty__icon"><i class="fa-solid fa-comments"></i></span>
                <strong>Vos messages</strong>
                <p>Choisissez un ami pour discuter, partager votre position ou un lieu.</p>
            </div>

            <div class="msg-thread" id="msg-thread" hidden>

                <header class="msg-chat__head">
                    <button type="button" class="msg-back msg-back--chat" id="msg-back-list"
                            aria-label="Retour aux conversations">
                        <i class="fa-solid fa-arrow-left"></i>
                    </button>
                    <span id="chat-av"></span>
                    <div class="msg-chat__who">
                        <strong id="chat-name"></strong>
                        <small>Ami(e)</small>
                    </div>
                </header>

                <div class="msg-scroll" id="msg-scroll">
                    <ul class="msg-items" id="msg-items"></ul>
                </div>

                <div class="msg-attach" id="msg-attach" hidden>
                    <button type="button" class="msg-attach__btn" id="attach-position">
                        <span class="msg-attach__ico"><i class="fa-solid fa-location-crosshairs"></i></span>
                        <span>
                            <strong>Ma position</strong>
                            <small>Envoyer où je suis</small>
                        </span>
                    </button>
                    <button type="button" class="msg-attach__btn" id="attach-place">
                        <span class="msg-attach__ico msg-attach__ico--blue"><i class="fa-solid fa-map-location-dot"></i></span>
                        <span>
                            <strong>Un lieu</strong>
                            <small>Chercher et envoyer</small>
                        </span>
                    </button>
                </div>

                <form class="msg-composer" id="msg-form" autocomplete="off">
                    <button type="button" class="msg-plus" id="msg-plus" aria-label="Partager une position ou un lieu"
                            aria-expanded="false">
                        <i class="fa-solid fa-plus"></i>
                    </button>

                    <textarea class="msg-input" id="msg-input" rows="1" maxlength="2000"
                              placeholder="Écrire un message…" aria-label="Votre message"></textarea>

                    <button type="submit" class="msg-send" id="msg-send" aria-label="Envoyer" disabled>
                        <i class="fa-solid fa-paper-plane"></i>
                    </button>
                </form>
            </div>
        </section>
    </main>

    @include('partials.places')

@endsection

@push('scripts')
    <script>
        window.AIZA.messages = { base: @json(url('/messages')) };
    </script>
    <script src="{{ asset('js/messages.js') }}"></script>
@endpush