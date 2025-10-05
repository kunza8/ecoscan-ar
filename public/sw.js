// EcoScan AR Service Worker - Stable Caching
const CACHE_NAME = 'ecoscan-ar-v1.4.0-stable';
const STATIC_CACHE = 'ecoscan-static-v1.4.0-stable';
const DYNAMIC_CACHE = 'ecoscan-dynamic-v1.4.0-stable';
const API_CACHE = 'ecoscan-api-v1.4.0-stable';

// Files to cache for offline functionality
const STATIC_FILES = [
  '/',
  '/index.html',
  '/static/css/main.css',
  '/static/js/main.js',
  '/manifest.json',
  // Add other static assets
];

// API endpoints and external resources that should be cached
const CACHEABLE_DOMAINS = [
  'fonts.googleapis.com',
  'fonts.gstatic.com',
  'cdn.jsdelivr.net'
];

// Install event - cache static assets
self.addEventListener('install', (event) => {
  console.log('EcoScan SW: Installing service worker');

  event.waitUntil(
    Promise.all([
      // Cache static files
      caches.open(STATIC_CACHE).then((cache) => {
        console.log('EcoScan SW: Caching static files');
        return cache.addAll(STATIC_FILES.filter(url => url !== '/'));
      }),
      // Skip waiting to activate immediately
      self.skipWaiting()
    ])
  );
});

// Activate event - clean up old caches
self.addEventListener('activate', (event) => {
  console.log('EcoScan SW: Activating service worker');

  event.waitUntil(
    Promise.all([
      // Clean up old caches
      caches.keys().then((cacheNames) => {
        return Promise.all(
          cacheNames.map((cacheName) => {
            if (cacheName !== STATIC_CACHE && cacheName !== DYNAMIC_CACHE) {
              console.log('EcoScan SW: Deleting old cache', cacheName);
              return caches.delete(cacheName);
            }
          })
        );
      }),
      // Take control immediately
      self.clients.claim()
    ])
  );
});

// Fetch event - implement caching strategies
self.addEventListener('fetch', (event) => {
  const { request } = event;
  const url = new URL(request.url);

  // Skip non-GET requests
  if (request.method !== 'GET') {
    return;
  }

  // Skip Chrome extension requests
  if (url.protocol === 'chrome-extension:') {
    return;
  }

  event.respondWith(handleFetch(request));
});

async function handleFetch(request) {
  const url = new URL(request.url);

  try {
    // Strategy 1: Cache First for static assets
    if (isStaticAsset(request)) {
      return await cacheFirst(request);
    }

    // Strategy 2: Network First for API calls
    if (isAPICall(request)) {
      return await networkFirst(request);
    }

    // Strategy 3: Stale While Revalidate for external resources
    if (isCacheableExternal(request)) {
      return await staleWhileRevalidate(request);
    }

    // Strategy 4: Network Only for everything else
    return await fetch(request);

  } catch (error) {
    console.warn('EcoScan SW: Fetch failed for', request.url, error);

    // Return offline fallback if available
    return await getOfflineFallback(request);
  }
}

// Cache First strategy
async function cacheFirst(request) {
  const cached = await caches.match(request);
  if (cached) {
    return cached;
  }

  try {
    const response = await fetch(request);
    if (response.ok) {
      const cache = await caches.open(STATIC_CACHE);
      cache.put(request, response.clone());
    }
    return response;
  } catch (error) {
    throw error;
  }
}

// Network First strategy
async function networkFirst(request) {
  try {
    const response = await fetch(request);
    if (response.ok) {
      const cache = await caches.open(DYNAMIC_CACHE);
      cache.put(request, response.clone());
    }
    return response;
  } catch (error) {
    const cached = await caches.match(request);
    if (cached) {
      return cached;
    }
    throw error;
  }
}

// Stale While Revalidate strategy
async function staleWhileRevalidate(request) {
  const cached = await caches.match(request);

  const fetchPromise = fetch(request).then((response) => {
    if (response.ok) {
      const cache = caches.open(DYNAMIC_CACHE);
      cache.then(c => c.put(request, response.clone()));
    }
    return response;
  }).catch(() => {
    // Network failed, return cached version if available
    return cached;
  });

  return cached || fetchPromise;
}

// Check if request is for static assets
function isStaticAsset(request) {
  const url = new URL(request.url);
  return (
    url.pathname.startsWith('/static/') ||
    url.pathname.endsWith('.css') ||
    url.pathname.endsWith('.js') ||
    url.pathname.endsWith('.ico') ||
    url.pathname.endsWith('.png') ||
    url.pathname.endsWith('.jpg') ||
    url.pathname.endsWith('.jpeg') ||
    url.pathname.endsWith('.svg') ||
    url.pathname.endsWith('.woff') ||
    url.pathname.endsWith('.woff2')
  );
}

// Check if request is an API call
function isAPICall(request) {
  const url = new URL(request.url);
  return (
    url.pathname.startsWith('/api/') ||
    url.hostname.includes('googleapis.com') ||
    url.hostname.includes('elevenlabs.io') ||
    url.hostname.includes('tensorflow.org')
  );
}

// Check if external resource should be cached
function isCacheableExternal(request) {
  const url = new URL(request.url);
  return CACHEABLE_DOMAINS.some(domain => url.hostname.includes(domain));
}

// Get offline fallback
async function getOfflineFallback(request) {
  const url = new URL(request.url);

  // Return cached version if available
  const cached = await caches.match(request);
  if (cached) {
    return cached;
  }

  // For navigation requests, return the main app
  if (request.mode === 'navigate') {
    const appShell = await caches.match('/');
    if (appShell) {
      return appShell;
    }
  }

  // Return a generic offline response
  return new Response(
    JSON.stringify({
      error: 'Offline',
      message: 'This content is not available offline'
    }),
    {
      status: 503,
      statusText: 'Service Unavailable',
      headers: {
        'Content-Type': 'application/json'
      }
    }
  );
}

// Handle background sync
self.addEventListener('sync', (event) => {
  console.log('EcoScan SW: Background sync triggered', event.tag);

  if (event.tag === 'sync-scan-results') {
    event.waitUntil(syncScanResults());
  }
});

// Sync scan results when back online
async function syncScanResults() {
  try {
    const cache = await caches.open(DYNAMIC_CACHE);
    const requests = await cache.keys();

    const pendingResults = requests.filter(request =>
      request.url.includes('pending-sync')
    );

    for (const request of pendingResults) {
      const response = await cache.match(request);
      if (response) {
        const data = await response.json();
        // Attempt to sync with server
        try {
          await fetch('/api/sync-results', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(data)
          });
          // Remove from cache after successful sync
          await cache.delete(request);
        } catch (error) {
          console.warn('EcoScan SW: Failed to sync result', error);
        }
      }
    }
  } catch (error) {
    console.error('EcoScan SW: Sync failed', error);
  }
}

// Handle push notifications
self.addEventListener('push', (event) => {
  console.log('EcoScan SW: Push notification received');

  let data = {};
  if (event.data) {
    try {
      data = event.data.json();
    } catch (error) {
      data = { title: 'EcoScan AR', body: event.data.text() };
    }
  }

  const options = {
    title: data.title || 'EcoScan AR',
    body: data.body || 'New notification',
    icon: '/icon-192x192.png',
    badge: '/icon-72x72.png',
    tag: 'ecoscan-notification',
    requireInteraction: false,
    actions: [
      {
        action: 'open',
        title: 'Open App'
      },
      {
        action: 'close',
        title: 'Dismiss'
      }
    ]
  };

  event.waitUntil(
    self.registration.showNotification(options.title, options)
  );
});

// Handle notification clicks
self.addEventListener('notificationclick', (event) => {
  console.log('EcoScan SW: Notification clicked', event.action);

  event.notification.close();

  if (event.action === 'open' || !event.action) {
    event.waitUntil(
      clients.matchAll({ type: 'window', includeUncontrolled: true }).then((clientList) => {
        // Check if app is already open
        for (const client of clientList) {
          if (client.url.includes(self.location.origin) && 'focus' in client) {
            return client.focus();
          }
        }
        // Open new window if app is not open
        if (clients.openWindow) {
          return clients.openWindow('/');
        }
      })
    );
  }
});

// Handle messages from main thread
self.addEventListener('message', (event) => {
  console.log('EcoScan SW: Message received', event.data);

  if (event.data && event.data.type === 'SKIP_WAITING') {
    self.skipWaiting();
  }

  if (event.data && event.data.type === 'CACHE_SCAN_RESULT') {
    cacheScanResult(event.data.result);
  }
});

// Cache scan result for offline access
async function cacheScanResult(result) {
  try {
    const cache = await caches.open(DYNAMIC_CACHE);
    const request = new Request(`/scan-results/${Date.now()}`, {
      method: 'GET'
    });
    const response = new Response(JSON.stringify(result), {
      headers: { 'Content-Type': 'application/json' }
    });
    await cache.put(request, response);
  } catch (error) {
    console.error('EcoScan SW: Failed to cache scan result', error);
  }
}

// Periodic background sync for model updates
self.addEventListener('periodicsync', (event) => {
  if (event.tag === 'model-update') {
    event.waitUntil(updateModels());
  }
});

// Update AI models
async function updateModels() {
  try {
    console.log('EcoScan SW: Checking for model updates');

    const modelUrls = [
      'https://storage.googleapis.com/tfjs-models/tfjs/coco-ssd/model.json',
      // Add other model URLs
    ];

    const cache = await caches.open(DYNAMIC_CACHE);

    for (const url of modelUrls) {
      try {
        const response = await fetch(url);
        if (response.ok) {
          await cache.put(url, response.clone());
          console.log('EcoScan SW: Updated model cache for', url);
        }
      } catch (error) {
        console.warn('EcoScan SW: Failed to update model', url, error);
      }
    }
  } catch (error) {
    console.error('EcoScan SW: Model update failed', error);
  }
}

// Cleanup old cache entries
async function cleanupCache() {
  try {
    const cache = await caches.open(DYNAMIC_CACHE);
    const requests = await cache.keys();

    const now = Date.now();
    const maxAge = 7 * 24 * 60 * 60 * 1000; // 7 days

    for (const request of requests) {
      const response = await cache.match(request);
      if (response) {
        const dateHeader = response.headers.get('date');
        if (dateHeader) {
          const responseDate = new Date(dateHeader).getTime();
          if (now - responseDate > maxAge) {
            await cache.delete(request);
          }
        }
      }
    }
  } catch (error) {
    console.error('EcoScan SW: Cache cleanup failed', error);
  }
}

// Run cleanup periodically
setInterval(cleanupCache, 24 * 60 * 60 * 1000); // Daily cleanup