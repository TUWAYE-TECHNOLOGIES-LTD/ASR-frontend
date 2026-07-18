import { useEffect, useState } from "react";
import { AvatarType } from "../components/therapy/SpeakingAvatar";
import { getProfile, getAvatarType } from "../utils/profile";

/**
 * Returns the correct avatar type for the currently logged-in user.
 * Reads from AsyncStorage on mount and defaults to "lady" while loading.
 *
 * Usage:
 *   const avatarType = useAvatarType();
 *   <SpeakingAvatar avatarType={avatarType} state={avatarState} />
 */
export function useAvatarType(): AvatarType {
  const [avatarType, setAvatarType] = useState<AvatarType>("lady");

  useEffect(() => {
    getProfile().then((profile) => {
      setAvatarType(getAvatarType(profile));
    });
  }, []);

  return avatarType;
}
