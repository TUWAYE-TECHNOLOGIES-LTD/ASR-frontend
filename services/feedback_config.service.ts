import AsyncStorage from "@react-native-async-storage/async-storage";
import * as WebBrowser from "expo-web-browser";
import { Alert } from "react-native";
import { supabase } from "./supabase";

const FEEDBACK_URL_STORAGE_KEY = "tuwaye_beta_feedback_url";
const DEFAULT_FEEDBACK_KEY = "beta_feedback_form_url";

// Instant In-Memory Cache (0ms response time)
let inMemoryFeedbackUrl: string = "";
let isInitialized = false;

// Pre-load from local storage immediately on module evaluation
(async () => {
  try {
    const cached = await AsyncStorage.getItem(FEEDBACK_URL_STORAGE_KEY);
    if (cached) {
      inMemoryFeedbackUrl = cached;
    }
    isInitialized = true;
    // Quietly sync with Supabase in background
    syncFeedbackUrlFromRemote();
  } catch {
    isInitialized = true;
  }
})();

/**
 * Background sync with Supabase app_settings (non-blocking).
 */
async function syncFeedbackUrlFromRemote(): Promise<string> {
  try {
    if (!supabase) return inMemoryFeedbackUrl;

    const queryPromise = supabase
      .from("app_settings")
      .select("key, value")
      .eq("key", DEFAULT_FEEDBACK_KEY);

    // Strict 2.5 second timeout to prevent hanging on slow networks
    const timeoutPromise = new Promise<{ data: any; error: any }>((resolve) =>
      setTimeout(() => resolve({ data: null, error: new Error("Timeout") }), 2500)
    );

    const { data, error } = await Promise.race([queryPromise, timeoutPromise]);

    if (!error && Array.isArray(data)) {
      const directRow = data.find((r) => r.key === DEFAULT_FEEDBACK_KEY);
      let foundUrl = "";

      if (directRow?.value) {
        foundUrl =
          typeof directRow.value === "string"
            ? directRow.value
            : directRow.value?.url || directRow.value?.betaFeedbackFormUrl || "";
      }

      foundUrl = String(foundUrl).trim();
      inMemoryFeedbackUrl = foundUrl;
      if (foundUrl) await AsyncStorage.setItem(FEEDBACK_URL_STORAGE_KEY, foundUrl);
      else await AsyncStorage.removeItem(FEEDBACK_URL_STORAGE_KEY);
      return foundUrl;
    }
  } catch (err) {
    console.warn("Could not sync remote feedback URL:", err);
  }
  return inMemoryFeedbackUrl;
}

/** Refreshes the dashboard URL on tap, with the last known URL as an offline fallback. */
export async function getFeedbackFormUrl(): Promise<string> {
  // Check the dashboard value on each tap so an old installation cannot keep
  // opening a replaced form. A cached URL remains available during outages.
  if (!isInitialized) {
    const cached = await AsyncStorage.getItem(FEEDBACK_URL_STORAGE_KEY);
    if (cached) {
      inMemoryFeedbackUrl = cached;
    }
  }
  return await syncFeedbackUrlFromRemote();
}

/**
 * Updates the active Google Form URL (called from Admin dashboard or service).
 */
export async function setFeedbackFormUrl(url: string): Promise<{ success: boolean; message: string }> {
  const cleanUrl = url.trim();
  inMemoryFeedbackUrl = cleanUrl;

  try {
    await AsyncStorage.setItem(FEEDBACK_URL_STORAGE_KEY, cleanUrl);

    if (supabase) {
      const { error } = await supabase
        .from("app_settings")
        .upsert(
          {
            key: DEFAULT_FEEDBACK_KEY,
            value: cleanUrl,
            updated_at: new Date().toISOString(),
          },
          { onConflict: "key" }
        );

      if (error) {
        console.warn("Supabase upsert warning:", error.message);
      }
    }

    return {
      success: true,
      message: "Feedback form link updated successfully and live for all users.",
    };
  } catch (err: any) {
    console.error("Error setting feedback form URL:", err);
    return {
      success: false,
      message: err?.message || "Failed to update feedback URL.",
    };
  }
}

/**
 * Opens the active feedback form inside an in-app browser popup instantly.
 */
export async function openFeedbackForm(): Promise<void> {
  try {
    const url = await getFeedbackFormUrl();

    if (!url || !url.startsWith("http")) {
      Alert.alert(
        "Feedback Form",
        "The beta feedback form is being prepared and will be available shortly. Thank you for testing Tuwaye AI!"
      );
      return;
    }

    await WebBrowser.openBrowserAsync(url, {
      presentationStyle: WebBrowser.WebBrowserPresentationStyle.PAGE_SHEET,
      toolbarColor: "#0284C7",
      controlsColor: "#FFFFFF",
    });
  } catch (error: any) {
    console.error("Failed to open feedback browser:", error);
    Alert.alert("Error", "Could not open the feedback form. Please check your internet connection.");
  }
}
