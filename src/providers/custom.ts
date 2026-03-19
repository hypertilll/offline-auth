import type { AuthAdapter, JsonObject, NormalizedAuthUser } from '../types';

export function defineAuthAdapter<
  TSession,
  TUser extends NormalizedAuthUser,
  TProfileUpdate extends JsonObject,
  TMagicLinkMetadata extends JsonObject,
  TSignUpMetadata extends JsonObject,
>(
  adapter: AuthAdapter<
    TSession,
    TUser,
    TProfileUpdate,
    TMagicLinkMetadata,
    TSignUpMetadata
  >,
): AuthAdapter<TSession, TUser, TProfileUpdate, TMagicLinkMetadata, TSignUpMetadata> {
  return adapter;
}
