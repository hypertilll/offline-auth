import * as LocalAuthentication from 'expo-local-authentication';
import { Platform } from 'react-native';

import type {
  BiometricAvailability,
  BiometricLock,
  BiometricPromptOptions,
} from '../types';

function normalizeAuthenticationType(type: LocalAuthentication.AuthenticationType): string {
  switch (type) {
    case LocalAuthentication.AuthenticationType.FINGERPRINT:
      return 'fingerprint';
    case LocalAuthentication.AuthenticationType.FACIAL_RECOGNITION:
      return 'face';
    case LocalAuthentication.AuthenticationType.IRIS:
      return 'iris';
    default:
      return 'unknown';
  }
}

export function createExpoBiometricLock(defaults?: {
  promptMessage?: string;
  cancelLabel?: string;
}): BiometricLock {
  return {
    async getAvailability(): Promise<BiometricAvailability> {
      if (Platform.OS === 'web') {
        return {
          available: false,
          enrolled: false,
          supportedTypes: [],
        };
      }

      const [hasHardware, isEnrolled, supportedAuthenticationTypes] = await Promise.all([
        LocalAuthentication.hasHardwareAsync(),
        LocalAuthentication.isEnrolledAsync(),
        LocalAuthentication.supportedAuthenticationTypesAsync(),
      ]);

      return {
        available: hasHardware && isEnrolled,
        enrolled: isEnrolled,
        supportedTypes: supportedAuthenticationTypes.map(normalizeAuthenticationType),
      };
    },

    async authenticate(options?: BiometricPromptOptions): Promise<boolean> {
      if (Platform.OS === 'web') {
        return false;
      }

      const result = await LocalAuthentication.authenticateAsync({
        promptMessage:
          options?.promptMessage ?? defaults?.promptMessage ?? 'Unlock your session',
        cancelLabel: options?.cancelLabel ?? defaults?.cancelLabel,
        disableDeviceFallback: false,
      });

      return result.success;
    },
  };
}
