"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.toAuthLinkErrorMessage = toAuthLinkErrorMessage;
function normalizeErrorMessage(error) {
    if (error instanceof Error) {
        return error.message;
    }
    return typeof error === 'string' ? error : 'Something went wrong.';
}
function toAuthLinkErrorMessage(error) {
    const message = normalizeErrorMessage(error);
    const normalizedMessage = message.toLowerCase();
    if (normalizedMessage.includes('expired')) {
        return 'This sign-in link has expired. Request a new one and try again.';
    }
    if ((normalizedMessage.includes('invalid') ||
        normalizedMessage.includes('already used') ||
        normalizedMessage.includes('no longer valid')) &&
        (normalizedMessage.includes('token') ||
            normalizedMessage.includes('otp') ||
            normalizedMessage.includes('code') ||
            normalizedMessage.includes('link'))) {
        return 'This sign-in link is no longer valid. Request a new one and try again.';
    }
    if (normalizedMessage.includes('network') ||
        normalizedMessage.includes('fetch') ||
        normalizedMessage.includes('timed out')) {
        return 'We could not verify this sign-in link right now. Check your connection and try again.';
    }
    return message;
}
