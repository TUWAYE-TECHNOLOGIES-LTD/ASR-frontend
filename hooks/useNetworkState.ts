import { useEffect, useState } from "react";
import { Platform } from "react-native";

export function useNetworkState() {
  const [isOffline, setIsOffline] = useState(false);

  useEffect(() => {
    let mounted = true;

    const checkStatus = async () => {
      if (Platform.OS === "web" && typeof navigator !== "undefined" && !navigator.onLine) {
        if (mounted) setIsOffline(true);
        return;
      }
      try {
        const controller = new AbortController();
        const timeout = setTimeout(() => controller.abort(), 4000);
        const res = await fetch("https://clients3.google.com/generate_204", {
          method: "HEAD",
          signal: controller.signal,
        });
        clearTimeout(timeout);
        if (mounted) setIsOffline(!res.ok && res.status !== 204);
      } catch {
        if (mounted) setIsOffline(true);
      }
    };

    checkStatus();
    const interval = setInterval(checkStatus, 15000);

    return () => {
      mounted = false;
      clearInterval(interval);
    };
  }, []);

  return { isOffline };
}
