import { Redirect } from "expo-router";

/** Redirect to main feedback screen if accessed via profile. */
export default function ProfileFeedback() {
  return <Redirect href="/(app)/feedback" />;
}
