// The demo does not cache anything offline: remove any worker left by an earlier version.
self.addEventListener("install", () => self.skipWaiting());
self.addEventListener("activate", event => {
    event.waitUntil(self.registration.unregister());
});
