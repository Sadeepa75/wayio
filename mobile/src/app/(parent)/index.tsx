import { Alert, Pressable, StyleSheet, Text, View } from "react-native"
import { SafeAreaView } from "react-native-safe-area-context"
import { useSession } from "@/ctx/session"
import { colors } from "@/lib/theme"

export default function ParentHome() {
  const { profile, session, signOut } = useSession()
  const firstName = profile?.full_name.split(" ")[0] || "there"

  const confirmSignOut = () =>
    Alert.alert("Sign out of Waylo?", "You'll need to sign in again.", [
      { text: "Cancel", style: "cancel" },
      { text: "Sign out", style: "destructive", onPress: () => signOut() },
    ])

  return (
    <SafeAreaView style={styles.safe}>
      <View style={styles.container}>
        <Text style={styles.eyebrow}>PARENT APP</Text>
        <Text style={styles.title}>Hello, {firstName}.</Text>
        <Text style={styles.subtitle}>{"You're signed in to Waylo."}</Text>

        <View style={styles.card}>
          <Text style={styles.cardLabel}>Name</Text>
          <Text style={styles.cardValue}>{profile?.full_name || "—"}</Text>
          <Text style={styles.cardLabel}>Email</Text>
          <Text style={styles.cardValue}>{session?.user.email}</Text>
          <Text style={styles.cardLabel}>Phone</Text>
          <Text style={styles.cardValue}>{profile?.phone || "—"}</Text>
        </View>

        <Text style={styles.note}>
          Trip tracking, notices and messages are coming in the next steps.
        </Text>

        <Pressable
          style={({ pressed }) => [styles.signOut, pressed && { opacity: 0.7 }]}
          onPress={confirmSignOut}
          accessibilityRole="button"
        >
          <Text style={styles.signOutText}>Sign out</Text>
        </Pressable>
      </View>
    </SafeAreaView>
  )
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.bg },
  container: { flex: 1, padding: 24 },
  eyebrow: {
    fontSize: 12,
    letterSpacing: 1.5,
    color: colors.blue,
    fontWeight: "700",
    marginTop: 16,
    marginBottom: 8,
  },
  title: { fontSize: 30, fontWeight: "800", color: colors.navy },
  subtitle: { fontSize: 15, color: colors.muted, marginTop: 6 },
  card: {
    marginTop: 28,
    backgroundColor: colors.white,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: colors.line,
    padding: 18,
  },
  cardLabel: { fontSize: 12, color: colors.muted, marginTop: 10 },
  cardValue: { fontSize: 16, color: colors.text, fontWeight: "600" },
  note: { color: colors.muted, fontSize: 14, marginTop: 20, lineHeight: 20 },
  signOut: {
    marginTop: "auto",
    minHeight: 52,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: colors.line,
    backgroundColor: colors.white,
    alignItems: "center",
    justifyContent: "center",
  },
  signOutText: { color: colors.red, fontSize: 16, fontWeight: "700" },
})
