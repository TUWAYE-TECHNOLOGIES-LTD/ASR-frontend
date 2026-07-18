import { useState } from "react";
import { AvatarType } from "../components/therapy/SpeakingAvatar";

/**
 * Returns the correct avatar type for the currently logged-in user.
 * Defaults to "lady" as avatar preferences have been removed upstream.
 *
 * Usage:
 *   const avatarType = useAvatarType();
 *   <SpeakingAvatar avatarType={avatarType} state={avatarState} />
 */
export function useAvatarType(): AvatarType {
  const [avatarType] = useState<AvatarType>("lady");
  return avatarType;
}
