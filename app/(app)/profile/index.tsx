import { Redirect } from "expo-router";

/** Profile tab is hidden — redirect to settings if somehow accessed. */
export default function ProfileIndex() {
  return <Redirect href="/(app)/settings" />;
}
