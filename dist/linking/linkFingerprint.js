"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.createAuthLinkFingerprint = createAuthLinkFingerprint;
function createAuthLinkFingerprint(url) {
    let hash = 5381;
    for (const character of url) {
        hash = (hash * 33) ^ character.charCodeAt(0);
    }
    return `auth_${(hash >>> 0).toString(16)}`;
}
