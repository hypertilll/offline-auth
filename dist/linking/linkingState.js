"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.shouldListenForAuthLinks = shouldListenForAuthLinks;
function shouldListenForAuthLinks(input) {
    if (!input.enabled) {
        return false;
    }
    if (!input.stopWhenAuthenticated) {
        return input.isAwaitingAuthLink;
    }
    return !input.isAuthenticated && input.isAwaitingAuthLink;
}
