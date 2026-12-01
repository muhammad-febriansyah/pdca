<!DOCTYPE html>
@php($site = \App\Models\SiteSetting::branding())
<html lang="{{ str_replace('_', '-', app()->getLocale()) }}">
    <head>
        <meta charset="utf-8">
        <meta name="viewport" content="width=device-width, initial-scale=1">

        <meta name="color-scheme" content="light">

        <style>
            html {
                background-color: #f6f8fe;
            }
        </style>

        <link rel="icon" href="{{ $site['favicon'] }}">
        <link rel="apple-touch-icon" href="{{ $site['favicon'] }}">

        @fonts

        @viteReactRefresh
        @vite(['resources/css/app.css', 'resources/js/app.tsx', "resources/js/pages/{$page['component']}.tsx"])
        <x-inertia::head>
            <title>{{ $site['name'] }}</title>
        </x-inertia::head>
    </head>
    <body class="font-sans antialiased">
        <x-inertia::app />
    </body>
</html>
