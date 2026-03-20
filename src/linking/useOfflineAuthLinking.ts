import { useCallback, useEffect, useMemo, useRef } from 'react';
import * as Linking from 'expo-linking';
import { Platform } from 'react-native';

import { useOfflineAuth } from '../react/OfflineAuthProvider';
import { shouldListenForAuthLinks } from './linkingState';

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

function shouldInspectCurrentWebUrl(): boolean {
  if (Platform.OS !== 'web' || typeof window === 'undefined') {
    return false;
  }

  return (
    window.location.hash.includes('access_token') ||
    window.location.hash.includes('token_hash') ||
    window.location.search.includes('code=')
  );
}

export function useOfflineAuthLinking(
  options?: OfflineAuthLinkingOptions,
): OfflineAuthLinkingController {
  const auth = useOfflineAuth();
  const processedUrlsRef = useRef(new Set<string>());
  const listeningState = useMemo(
    () =>
      shouldListenForAuthLinks({
        enabled: options?.enabled ?? true,
        isAuthenticated: auth.isAuthenticated,
        isAwaitingAuthLink: auth.isAwaitingAuthLink,
        stopWhenAuthenticated: options?.stopWhenAuthenticated ?? true,
      }),
    [
      auth.isAuthenticated,
      auth.isAwaitingAuthLink,
      options?.enabled,
      options?.stopWhenAuthenticated,
    ],
  );

  useEffect(() => {
    if (!auth.isAuthenticated) {
      processedUrlsRef.current.clear();
    }
  }, [auth.isAuthenticated]);

  const processUrl = useCallback(
    async (url: string, source: OfflineAuthLinkSource = 'event') => {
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
        options?.onHandled?.({
          source,
          url: normalizedUrl,
          handled,
        });

        if (
          handled &&
          Platform.OS === 'web' &&
          typeof window !== 'undefined' &&
          window.history?.replaceState
        ) {
          window.history.replaceState(null, '', window.location.pathname);
        }

        return handled;
      } catch (error) {
        processedUrlsRef.current.delete(normalizedUrl);
        options?.onError?.(error, {
          source,
          url: normalizedUrl,
        });
        return false;
      }
    },
    [auth.handleUrl, options],
  );

  useEffect(() => {
    if (!listeningState) {
      return undefined;
    }

    let active = true;
    const delayedCheckMs = options?.delayedCheckMs ?? 750;

    const processInitialUrls = async () => {
      const candidates = new Set<string>();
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
      } catch (error) {
        if (!active) {
          return;
        }

        options?.onError?.(error, {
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
  }, [listeningState, options?.delayedCheckMs, options?.onError, processUrl]);

  return {
    isListening: listeningState,
    processUrl,
  };
}
