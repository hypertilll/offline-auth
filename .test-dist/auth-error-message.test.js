"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const strict_1 = __importDefault(require("node:assert/strict"));
const node_test_1 = require("node:test");
const { toAuthLinkErrorMessage } = require('../dist/react/authErrorMessage.js');
(0, node_test_1.test)('maps expired auth-link errors into a user-facing message', () => {
    strict_1.default.equal(toAuthLinkErrorMessage(new Error('Email link is invalid or has expired')), 'This sign-in link has expired. Request a new one and try again.');
});
(0, node_test_1.test)('maps invalid auth-link errors into a user-facing message', () => {
    strict_1.default.equal(toAuthLinkErrorMessage(new Error('OTP is invalid or has already been used')), 'This sign-in link is no longer valid. Request a new one and try again.');
});
