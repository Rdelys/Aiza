@extends('layouts.app')

@section('content')

    @guest
        @include('partials.hero')
        @include('partials.modals.register')
        @include('partials.modals.login')
        @include('partials.modals.otp')
    @endguest

    @auth
        @include('partials.header')
        @include('partials.map')
        @include('partials.modals.profile')
        @include('partials.modals.friends')
        @include('partials.places')
    @endauth

@endsection