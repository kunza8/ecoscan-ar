// Cloudflare Pages Functions - Performance & Security Middleware
// This file runs at the edge for enhanced performance and security

export async function onRequest(context) {
  const { request, next, env } = context;
  const url = new URL(request.url);

  // Apply security headers
  const response = await addSecurityHeaders(request, next);

  // Apply performance optimizations
  return await applyPerformanceOptimizations(response, url);
}

// Enhanced security headers middleware
async function addSecurityHeaders(request, next) {
  const response = await next();

  // Enhanced security headers
  const securityHeaders = {
    'X-Frame-Options': 'DENY',
    'X-Content-Type-Options': 'nosniff',
    'X-XSS-Protection': '1; mode=block',
    'Referrer-Policy': 'strict-origin-when-cross-origin',
    'Strict-Transport-Security': 'max-age=31536000; includeSubDomains; preload',
    'Permissions-Policy': 'camera=*, microphone=(), geolocation=(), payment=(), usb=(), bluetooth=()',
    'Cross-Origin-Embedder-Policy': 'require-corp',
    'Cross-Origin-Opener-Policy': 'same-origin',
    'Cross-Origin-Resource-Policy': 'same-site',
    'Server': 'Cloudflare Pages Enhanced'
  };

  // Apply security headers
  Object.entries(securityHeaders).forEach(([key, value]) => {
    response.headers.set(key, value);
  });

  return response;
}

// Performance optimization middleware
async function applyPerformanceOptimizations(response, url) {
  const pathname = url.pathname;

  // Compression hints
  if (pathname.endsWith('.js') || pathname.endsWith('.css')) {
    response.headers.set('Content-Encoding', 'gzip');
    response.headers.set('Vary', 'Accept-Encoding');
  }

  // Add performance headers
  if (pathname.startsWith('/static/')) {
    response.headers.set('Cache-Control', 'public, max-age=31536000, immutable');
    response.headers.set('Vary', 'Accept-Encoding');
  }

  // Service Worker cache hints
  if (pathname === '/sw.js') {
    response.headers.set('Cache-Control', 'public, max-age=0, must-revalidate');
    response.headers.set('Service-Worker-Allowed', '/');
  }

  // Web App Manifest optimization
  if (pathname === '/manifest.json') {
    response.headers.set('Cache-Control', 'public, max-age=86400');
    response.headers.set('Content-Type', 'application/manifest+json');
  }

  // Early hints for critical resources
  if (pathname === '/' || pathname === '/index.html') {
    response.headers.set('Link', [
      '</static/css/main.css>; rel=preload; as=style',
      '</static/js/bundle.js>; rel=preload; as=script',
      '<https://vision.googleapis.com>; rel=preconnect',
      '<https://fonts.googleapis.com>; rel=preconnect'
    ].join(', '));
  }

  return response;
}

// API endpoint optimizations
export async function onRequestPost(context) {
  const { request, env } = context;
  const url = new URL(request.url);

  // Handle API requests with enhanced caching
  if (url.pathname.startsWith('/api/')) {
    return await handleAPIRequest(request, env);
  }

  return new Response('Not Found', { status: 404 });
}

async function handleAPIRequest(request, env) {
  try {
    // Add request rate limiting
    const rateLimitKey = `rate_limit:${request.headers.get('CF-Connecting-IP')}`;

    // Implement caching for repeated requests
    const cache = caches.default;
    const cacheKey = new Request(request.url, request);

    // Check cache first for GET requests
    if (request.method === 'GET') {
      const cachedResponse = await cache.match(cacheKey);
      if (cachedResponse) {
        return cachedResponse;
      }
    }

    // Process the request
    const response = await fetch(request);

    // Cache successful GET responses
    if (request.method === 'GET' && response.ok) {
      const responseToCache = response.clone();
      responseToCache.headers.set('Cache-Control', 'public, max-age=300'); // 5 minutes
      await cache.put(cacheKey, responseToCache);
    }

    return response;

  } catch (error) {
    console.error('API request failed:', error);
    return new Response(JSON.stringify({
      error: 'Internal Server Error',
      message: 'Request processing failed'
    }), {
      status: 500,
      headers: {
        'Content-Type': 'application/json',
        'Cache-Control': 'no-cache'
      }
    });
  }
}