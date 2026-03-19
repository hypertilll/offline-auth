export type OfflineAuthLinkSource = 'initial' | 'event' | 'delayed';
export interface OfflineAuthLinkContext {
    source: OfflineAuthLinkSource;
    url: string | null;
}
export interface OfflineAuthHandleResult extends OfflineAuthLinkContext {
    handled: boolean;
}
export interface OfflineAuthLinkingOptions {
    enabled?: boolean;
    stopWhenAuthenticated?: boolean;
    delayedCheckMs?: number;
    onHandled?(result: OfflineAuthHandleResult): void;
    onError?(error: unknown, context: OfflineAuthLinkContext): void;
}
export interface OfflineAuthLinkingController {
    isListening: boolean;
    processUrl(url: string, source?: OfflineAuthLinkSource): Promise<boolean>;
}
export declare function useOfflineAuthLinking(options?: OfflineAuthLinkingOptions): OfflineAuthLinkingController;
//# sourceMappingURL=useOfflineAuthLinking.d.ts.map