"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const strict_1 = __importDefault(require("node:assert/strict"));
const node_test_1 = require("node:test");
const { DEFAULT_SECURE_STORE_CHUNK_SIZE, chunkStoredValue, createChunkMarker, parseChunkMarker, } = require('../dist/storage/chunkedValue.js');
(0, node_test_1.test)('chunks oversized secure-store values into safe pieces', () => {
    const value = 'x'.repeat(DEFAULT_SECURE_STORE_CHUNK_SIZE * 2 + 24);
    const chunks = chunkStoredValue(value);
    strict_1.default.equal(chunks.length, 3);
    strict_1.default.equal(chunks.join(''), value);
    strict_1.default.ok(chunks.every((chunk) => chunk.length <= DEFAULT_SECURE_STORE_CHUNK_SIZE));
});
(0, node_test_1.test)('creates and parses chunk markers safely', () => {
    const marker = createChunkMarker(3);
    strict_1.default.equal(marker, '__chunked__:3');
    strict_1.default.equal(parseChunkMarker(marker), 3);
    strict_1.default.equal(parseChunkMarker('plain-value'), null);
});
