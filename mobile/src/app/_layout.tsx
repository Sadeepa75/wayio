import { Stack } from "expo-router"
import { StatusBar } from "expo-status-bar"
import { ActivityIndicator, View } from "react-native"
import { SessionProvider, useSession } from "@/ctx/session"
import { colors } from "@/lib/theme"

function RootNavigator() {
  const { session, profile, loading } = useSession()

  const isParent = !!session && profile?.role === "parent"

  return (
    <View style={{ flex: 1 }}>
    <Stack screenOptions={{ headerShown: false }}>
      {/* Only signed-in parents can see the parent screens */}
      <Stack.Protected guard={isParent}>
        <Stack.Screen name="(parent)" />
      </Stack.Protected>

      {/* Everyone else sees the sign-in screen */}
      <Stack.Protected guard={!isParent}>
        <Stack.Screen name="sign-in" />
        <Stack.Screen name="sign-up" />
      </Stack.Protected>
    </Stack>

      {/* Cover the screen while we check who is signed in */}
      {loading && (
        <View
          style={{
            position: "absolute",
            top: 0,
            right: 0,
            bottom: 0,
            left: 0,
            alignItems: "center",
            justifyContent: "center",
            backgroundColor: colors.bg,
          }}
        >
          <ActivityIndicator size="large" color={colors.blue} />
        </View>
      )}
    </View>
  )
}

export default function RootLayout() {
  return (
    <SessionProvider>
      <StatusBar style="dark" />
      <RootNavigator />
    </SessionProvider>
  )
}
