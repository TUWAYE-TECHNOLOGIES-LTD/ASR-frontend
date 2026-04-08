import { useEffect, useState } from "react";
import {
  logEndpointStatus,
  testASRConnectivity,
} from "../services/asr.service";

export function useEndpointStatus() {
  const [asrAvailable, setAsrAvailable] = useState<boolean | null>(null);
  const [isChecking, setIsChecking] = useState(false);

  const checkStatus = async () => {
    setIsChecking(true);
    try {
      await logEndpointStatus();
      const result = await testASRConnectivity();
      setAsrAvailable(result.available);
    } catch (err) {
      console.error("Error checking endpoint status:", err);
      setAsrAvailable(false);
    } finally {
      setIsChecking(false);
    }
  };

  // Check on mount
  useEffect(() => {
    checkStatus();
  }, []);

  return {
    asrAvailable,
    isChecking,
    checkStatus,
  };
}
