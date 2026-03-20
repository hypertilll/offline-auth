"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const strict_1 = __importDefault(require("node:assert/strict"));
const node_test_1 = require("node:test");
const { shouldListenForAuthLinks } = require('../dist/linking/linkingState.js');
(0, node_test_1.test)('stops auth-link listening once authenticated when configured to do so', () => {
    strict_1.default.equal(shouldListenForAuthLinks({
        enabled: true,
        isAuthenticated: false,
        isAwaitingAuthLink: true,
        stopWhenAuthenticated: true,
    }), true);
    strict_1.default.equal(shouldListenForAuthLinks({
        enabled: true,
        isAuthenticated: true,
        isAwaitingAuthLink: true,
        stopWhenAuthenticated: true,
    }), false);
    strict_1.default.equal(shouldListenForAuthLinks({
        enabled: true,
        isAuthenticated: true,
        isAwaitingAuthLink: true,
        stopWhenAuthenticated: false,
    }), true);
    strict_1.default.equal(shouldListenForAuthLinks({
        enabled: true,
        isAuthenticated: false,
        isAwaitingAuthLink: false,
        stopWhenAuthenticated: true,
    }), false);
});
