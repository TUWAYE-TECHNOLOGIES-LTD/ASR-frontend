import { Redirect } from "expo-router";

/** Profile tab is implemented as Settings — avoid empty route file. */
export default function ProfileIndex() {
  return <Redirect href="/(app)/settings" />;
}
