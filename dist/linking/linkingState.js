"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.shouldListenForAuthLinks = shouldListenForAuthLinks;
function shouldListenForAuthLinks(input) {
    if (!input.enabled) {
        return false;
    }
    if (!input.stopWhenAuthenticated) {
        return true;
    }
    return !input.isAuthenticated;
}
