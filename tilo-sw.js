/* tilo-sw.js — Service Worker سبک و ایمن برای نوتیفیکیشن‌های تقویم Tilo */
'use strict';

self.addEventListener('install', function () {
    self.skipWaiting();
});

self.addEventListener('activate', function (event) {
    event.waitUntil(self.clients.claim());
});

self.addEventListener('notificationclick', function (event) {
    var tag = event.notification && event.notification.tag ? event.notification.tag : '';
    if (tag !== 'tilo-live-status') {
        event.notification.close();
    }

    var targetUrl = self.registration.scope || './';
    event.waitUntil(
        self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then(function (clientList) {
            for (var i = 0; i < clientList.length; i++) {
                var client = clientList[i];
                if (client.url && client.url.indexOf(targetUrl) === 0 && 'focus' in client) {
                    return client.focus();
                }
            }
            if (self.clients.openWindow) {
                return self.clients.openWindow(targetUrl);
            }
        })
    );
});
