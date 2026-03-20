"use strict";
var __createBinding = (this && this.__createBinding) || (Object.create ? (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    var desc = Object.getOwnPropertyDescriptor(m, k);
    if (!desc || ("get" in desc ? !m.__esModule : desc.writable || desc.configurable)) {
      desc = { enumerable: true, get: function() { return m[k]; } };
    }
    Object.defineProperty(o, k2, desc);
}) : (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    o[k2] = m[k];
}));
var __setModuleDefault = (this && this.__setModuleDefault) || (Object.create ? (function(o, v) {
    Object.defineProperty(o, "default", { enumerable: true, value: v });
}) : function(o, v) {
    o["default"] = v;
});
var __importStar = (this && this.__importStar) || (function () {
    var ownKeys = function(o) {
        ownKeys = Object.getOwnPropertyNames || function (o) {
            var ar = [];
            for (var k in o) if (Object.prototype.hasOwnProperty.call(o, k)) ar[ar.length] = k;
            return ar;
        };
        return ownKeys(o);
    };
    return function (mod) {
        if (mod && mod.__esModule) return mod;
        var result = {};
        if (mod != null) for (var k = ownKeys(mod), i = 0; i < k.length; i++) if (k[i] !== "default") __createBinding(result, mod, k[i]);
        __setModuleDefault(result, mod);
        return result;
    };
})();
Object.defineProperty(exports, "__esModule", { value: true });
exports.useOfflineAuthLinking = useOfflineAuthLinking;
const react_1 = require("react");
const Linking = __importStar(require("expo-linking"));
const react_native_1 = require("react-native");
const OfflineAuthProvider_1 = require("../react/OfflineAuthProvider");
const linkingState_1 = require("./linkingState");
function shouldInspectCurrentWebUrl() {
    if (react_native_1.Platform.OS !== 'web' || typeof window === 'undefined') {
        return false;
    }
    return (window.location.hash.includes('access_token') ||
        window.location.hash.includes('token_hash') ||
        window.location.search.includes('code='));
}
function useOfflineAuthLinking(options) {
    const auth = (0, OfflineAuthProvider_1.useOfflineAuth)();
    const processedUrlsRef = (0, react_1.useRef)(new Set());
    const listeningState = (0, react_1.useMemo)(() => {
        var _a, _b;
        return (0, linkingState_1.shouldListenForAuthLinks)({
            enabled: (_a = options === null || options === void 0 ? void 0 : options.enabled) !== null && _a !== void 0 ? _a : true,
            isAuthenticated: auth.isAuthenticated,
            isAwaitingAuthLink: auth.isAwaitingAuthLink,
            stopWhenAuthenticated: (_b = options === null || options === void 0 ? void 0 : options.stopWhenAuthenticated) !== null && _b !== void 0 ? _b : true,
        });
    }, [
        auth.isAuthenticated,
        auth.isAwaitingAuthLink,
        options === null || options === void 0 ? void 0 : options.enabled,
        options === null || options === void 0 ? void 0 : options.stopWhenAuthenticated,
    ]);
    (0, react_1.useEffect)(() => {
        if (!auth.isAuthenticated) {
            processedUrlsRef.current.clear();
        }
    }, [auth.isAuthenticated]);
    const processUrl = (0, react_1.useCallback)(async (url, source = 'event') => {
        var _a, _b, _c;
        const normalizedUrl = url.trim();
        if (!normalizedUrl) {
            return false;
        }
        if (processedUrlsRef.current.has(normalizedUrl)) {
            return false;
        }
        processedUrlsRef.current.add(normalizedUrl);
        try {
            const handled = await auth.handleUrl(normalizedUrl);
            (_a = options === null || options === void 0 ? void 0 : options.onHandled) === null || _a === void 0 ? void 0 : _a.call(options, {
                source,
                url: normalizedUrl,
                handled,
            });
            if (handled &&
                react_native_1.Platform.OS === 'web' &&
                typeof window !== 'undefined' &&
                ((_b = window.history) === null || _b === void 0 ? void 0 : _b.replaceState)) {
                window.history.replaceState(null, '', window.location.pathname);
            }
            return handled;
        }
        catch (error) {
            processedUrlsRef.current.delete(normalizedUrl);
            (_c = options === null || options === void 0 ? void 0 : options.onError) === null || _c === void 0 ? void 0 : _c.call(options, error, {
                source,
                url: normalizedUrl,
            });
            return false;
        }
    }, [auth.handleUrl, options]);
    (0, react_1.useEffect)(() => {
        var _a;
        if (!listeningState) {
            return undefined;
        }
        let active = true;
        const delayedCheckMs = (_a = options === null || options === void 0 ? void 0 : options.delayedCheckMs) !== null && _a !== void 0 ? _a : 750;
        const processInitialUrls = async () => {
            var _a;
            const candidates = new Set();
            const linkingUrl = Linking.getLinkingURL();
            if (linkingUrl) {
                candidates.add(linkingUrl);
            }
            try {
                const initialUrl = await Linking.getInitialURL();
                if (!active) {
                    return;
                }
                if (initialUrl) {
                    candidates.add(initialUrl);
                }
            }
            catch (error) {
                if (!active) {
                    return;
                }
                (_a = options === null || options === void 0 ? void 0 : options.onError) === null || _a === void 0 ? void 0 : _a.call(options, error, {
                    source: 'initial',
                    url: null,
                });
            }
            if (shouldInspectCurrentWebUrl()) {
                candidates.add(window.location.href);
            }
            for (const candidate of candidates) {
                if (!active) {
                    return;
                }
                await processUrl(candidate, 'initial');
            }
        };
        const subscription = Linking.addEventListener('url', ({ url }) => {
            void processUrl(url, 'event');
        });
        void processInitialUrls();
        const delayedCheck = setTimeout(() => {
            if (!active) {
                return;
            }
            const currentUrl = Linking.getLinkingURL();
            if (currentUrl) {
                void processUrl(currentUrl, 'delayed');
            }
        }, delayedCheckMs);
        return () => {
            active = false;
            clearTimeout(delayedCheck);
            subscription.remove();
        };
    }, [listeningState, options === null || options === void 0 ? void 0 : options.delayedCheckMs, options === null || options === void 0 ? void 0 : options.onError, processUrl]);
    return {
        isListening: listeningState,
        processUrl,
    };
}
