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
exports.createExpoBiometricLock = createExpoBiometricLock;
const LocalAuthentication = __importStar(require("expo-local-authentication"));
const react_native_1 = require("react-native");
function normalizeAuthenticationType(type) {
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
function createExpoBiometricLock(defaults) {
    return {
        async getAvailability() {
            if (react_native_1.Platform.OS === 'web') {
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
        async authenticate(options) {
            var _a, _b, _c;
            if (react_native_1.Platform.OS === 'web') {
                return false;
            }
            const result = await LocalAuthentication.authenticateAsync({
                promptMessage: (_b = (_a = options === null || options === void 0 ? void 0 : options.promptMessage) !== null && _a !== void 0 ? _a : defaults === null || defaults === void 0 ? void 0 : defaults.promptMessage) !== null && _b !== void 0 ? _b : 'Unlock your session',
                cancelLabel: (_c = options === null || options === void 0 ? void 0 : options.cancelLabel) !== null && _c !== void 0 ? _c : defaults === null || defaults === void 0 ? void 0 : defaults.cancelLabel,
                disableDeviceFallback: false,
            });
            return result.success;
        },
    };
}
