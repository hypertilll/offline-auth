"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.DEFAULT_SECURE_STORE_CHUNK_SIZE = void 0;
exports.chunkStoredValue = chunkStoredValue;
exports.createChunkMarker = createChunkMarker;
exports.parseChunkMarker = parseChunkMarker;
const CHUNK_MARKER_PREFIX = '__chunked__:';
exports.DEFAULT_SECURE_STORE_CHUNK_SIZE = 1500;
function chunkStoredValue(value, chunkSize = exports.DEFAULT_SECURE_STORE_CHUNK_SIZE) {
    if (chunkSize <= 0) {
        return [value];
    }
    if (value.length <= chunkSize) {
        return [value];
    }
    const chunks = [];
    for (let index = 0; index < value.length; index += chunkSize) {
        chunks.push(value.slice(index, index + chunkSize));
    }
    return chunks;
}
function createChunkMarker(chunkCount) {
    return `${CHUNK_MARKER_PREFIX}${chunkCount}`;
}
function parseChunkMarker(value) {
    if (!(value === null || value === void 0 ? void 0 : value.startsWith(CHUNK_MARKER_PREFIX))) {
        return null;
    }
    const chunkCount = Number(value.slice(CHUNK_MARKER_PREFIX.length));
    return Number.isInteger(chunkCount) && chunkCount > 0 ? chunkCount : null;
}
