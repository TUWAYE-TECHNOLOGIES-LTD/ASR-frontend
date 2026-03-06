import { Redirect } from "expo-router";

export default function TalkScreen() {
  return <Redirect href={"/(app)/communication" as any} />;
}
