import * as FileSystem from "expo-file-system/legacy";

export function getMimeType(uri: string): string {
  const ext = uri.split(".").pop()?.toLowerCase();
  switch (ext) {
    case "m4a":
      return "audio/m4a";
    case "aac":
      return "audio/aac";
    case "mp4":
      return "audio/mp4";
    case "wav":
      return "audio/wav";
    case "webm":
      return "audio/webm";
    case "ogg":
      return "audio/ogg";
    default:
      return "audio/m4a";
  }
}

export async function readAudioAsBase64(audioUri: string): Promise<string> {
  const uri = audioUri.startsWith("file://")
    ? audioUri
    : `file://${audioUri}`;

  const fileInfo = await FileSystem.getInfoAsync(uri);
  if (!fileInfo.exists) {
    throw new Error(`Audio file does not exist at path: ${uri}`);
  }

  const base64 = await FileSystem.readAsStringAsync(uri, {
    encoding: FileSystem.EncodingType.Base64,
  });

  if (!base64?.length) {
    throw new Error(
      "Audio file is empty (0 bytes). Recording may have failed.",
    );
  }

  return base64;
}
