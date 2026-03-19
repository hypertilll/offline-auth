export declare const DEFAULT_SECURE_STORE_CHUNK_SIZE = 1500;
export declare function chunkStoredValue(value: string, chunkSize?: number): string[];
export declare function createChunkMarker(chunkCount: number): string;
export declare function parseChunkMarker(value: string | null): number | null;
//# sourceMappingURL=chunkedValue.d.ts.map