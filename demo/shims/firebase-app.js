// Stand-in for "firebase-admin/app" in the browser demo: no real Firebase project is used.
const apps = [];
function initializeApp(options) {
    const app = { name: "demo", options: options || {} };
    apps.push(app);
    return app;
}
module.exports = { cert: value => value, getApps: () => apps, initializeApp };
