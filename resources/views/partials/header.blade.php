<header class="topbar">

    <div class="topbar__left">
        @include('partials.user-menu')
    </div>

    <a href="{{ route('home') }}" class="topbar__logo" aria-label="AIZA ?">
        <span class="ch" style="--i:0" aria-hidden="true">A</span>
        <span class="ch" style="--i:1" aria-hidden="true">I</span>
        <span class="ch" style="--i:2" aria-hidden="true">Z</span>
        <span class="ch" style="--i:3" aria-hidden="true">A</span>
        <span class="ch q" style="--i:4" aria-hidden="true">?</span>
    </a>

    <div class="topbar__right" aria-hidden="true"></div>
</header>