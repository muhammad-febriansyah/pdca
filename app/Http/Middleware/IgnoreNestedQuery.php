<?php

namespace App\Http\Middleware;

use Closure;
use Illuminate\Http\Request;
use Symfony\Component\HttpFoundation\Response;

/**
 * No page reads a list from its query string, so "?search[]=x" is treated as
 * if it was not given instead of breaking the page.
 */
class IgnoreNestedQuery
{
    /**
     * @param  Closure(Request): Response  $next
     */
    public function handle(Request $request, Closure $next): Response
    {
        $request->query->replace(array_filter($request->query->all(), fn (mixed $value) => ! is_array($value)));

        return $next($request);
    }
}
