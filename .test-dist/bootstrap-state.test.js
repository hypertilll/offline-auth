"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const strict_1 = __importDefault(require("node:assert/strict"));
const node_test_1 = require("node:test");
const { canApplyBootstrapResult } = require('../dist/react/bootstrapState.js');
(0, node_test_1.test)('only applies bootstrap results while auth state is still booting', () => {
    strict_1.default.equal(canApplyBootstrapResult('booting'), true);
    strict_1.default.equal(canApplyBootstrapResult('authenticated'), false);
    strict_1.default.equal(canApplyBootstrapResult('unauthenticated'), false);
});
