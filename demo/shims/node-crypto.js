// Minimal "node:crypto" for the browser demo: only what the API handlers call.
function createHash() {
    let text = "";
    const hash = {
        update(value) {
            text += String(value);
            return hash;
        },
        digest() {
            let h1 = 0x811c9dc5;
            for (let i = 0; i < text.length; i++) {
                h1 ^= text.charCodeAt(i);
                h1 = Math.imul(h1, 0x01000193) >>> 0;
            }
            return h1.toString(16).padStart(8, "0");
        }
    };
    return hash;
}
module.exports = { createHash, randomUUID: () => globalThis.crypto.randomUUID() };
