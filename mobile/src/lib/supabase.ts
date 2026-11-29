import "expo-sqlite/localStorage/install"
import { createClient } from "@supabase/supabase-js"
import { AppState } from "react-native"

const supabaseUrl = process.env.EXPO_PUBLIC_SUPABASE_URL
const supabaseKey = process.env.EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY

if (!supabaseUrl || !supabaseKey) {
  throw new Error(
    "Missing Supabase settings. Add EXPO_PUBLIC_SUPABASE_URL and EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY to mobile/.env, then restart with: npx expo start --clear",
  )
}

export const supabase = createClient(supabaseUrl, supabaseKey, {
  auth: {
    // Keeps the user logged in after the app is closed
    storage: localStorage,
    autoRefreshToken: true,
    persistSession: true,
    // Phones have no browser URL to read a session from
    detectSessionInUrl: false,
  },
})

// Only refresh the login token while the app is open on screen
AppState.addEventListener("change", (state) => {
  if (state === "active") supabase.auth.startAutoRefresh()
  else supabase.auth.stopAutoRefresh()
})
