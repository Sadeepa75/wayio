import { router } from "expo-router"
import { useState } from "react"
import {
  ActivityIndicator,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  Text,
  TextInput,
  View,
} from "react-native"
import { SafeAreaView } from "react-native-safe-area-context"
import { useSession } from "@/ctx/session"
import { authStyles } from "@/lib/auth-styles"
import { colors } from "@/lib/theme"

export default function SignUp() {
  const { signUp } = useSession()
  const [fullName, setFullName] = useState("")
  const [email, setEmail] = useState("")
  const [phone, setPhone] = useState("")
  const [password, setPassword] = useState("")
  const [confirm, setConfirm] = useState("")
  const [showPassword, setShowPassword] = useState(false)
  const [accepted, setAccepted] = useState(false)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState("")
  // Set when the account was created but the email still needs confirming
  const [sentTo, setSentTo] = useState("")

  const goToSignIn = () =>
    router.canGoBack() ? router.back() : router.replace("/sign-in")

  const onSignUp = async () => {
    setError("")
    if (!fullName.trim() || !email.trim() || !phone.trim()) {
      setError("Please fill in your name, email and phone number.")
      return
    }
    if (password.length < 8) {
      setError("Your password must be at least 8 characters.")
      return
    }
    if (password !== confirm) {
      setError("Your passwords don't match. Please try again.")
      return
    }
    if (!accepted) {
      setError("Please accept the terms and privacy policy.")
      return
    }
    setBusy(true)
    const result = await signUp({
      fullName: fullName.trim(),
      email: email.trim(),
      phone: phone.trim(),
      password,
    })
    setBusy(false)
    if (result.error) setError(result.error)
    // If email confirmation is off, the user is signed in straight away
    // and the app opens the parent home automatically.
    else if (result.needsConfirmation) setSentTo(email.trim())
  }

  if (sentTo) {
    return (
      <SafeAreaView style={authStyles.safe}>
        <View style={[authStyles.container, { flex: 1 }]}>
          <Text style={authStyles.eyebrow}>ALMOST THERE</Text>
          <Text style={authStyles.title}>Check your inbox.</Text>
          <Text style={authStyles.subtitle}>
            We sent a confirmation link to {sentTo}. Open it, then come back
            and sign in.
          </Text>
          <Pressable
            style={({ pressed }) => [
              authStyles.button,
              pressed && { opacity: 0.8 },
            ]}
            onPress={goToSignIn}
            accessibilityRole="button"
          >
            <Text style={authStyles.buttonText}>Back to sign in</Text>
          </Pressable>
        </View>
      </SafeAreaView>
    )
  }

  return (
    <SafeAreaView style={authStyles.safe}>
      <KeyboardAvoidingView
        style={{ flex: 1 }}
        behavior={Platform.OS === "ios" ? "padding" : undefined}
      >
        <ScrollView
          contentContainerStyle={authStyles.container}
          keyboardShouldPersistTaps="handled"
        >
          <Pressable
            style={authStyles.backButton}
            onPress={goToSignIn}
            accessibilityRole="button"
            hitSlop={10}
          >
            <Text style={authStyles.linkText}>‹ Back</Text>
          </Pressable>

          <Text style={authStyles.eyebrow}>PARENT APP</Text>
          <Text style={authStyles.title}>Join the journey.</Text>
          <Text style={authStyles.subtitle}>Create your parent account.</Text>

          <Text style={authStyles.label}>Full name</Text>
          <TextInput
            style={authStyles.input}
            value={fullName}
            onChangeText={setFullName}
            placeholder="Your full name"
            placeholderTextColor={colors.muted}
            autoComplete="name"
            textContentType="name"
            autoCapitalize="words"
            editable={!busy}
          />

          <Text style={authStyles.label}>Email address</Text>
          <TextInput
            style={authStyles.input}
            value={email}
            onChangeText={setEmail}
            placeholder="you@example.com"
            placeholderTextColor={colors.muted}
            autoCapitalize="none"
            autoCorrect={false}
            keyboardType="email-address"
            autoComplete="email"
            textContentType="emailAddress"
            editable={!busy}
          />

          <Text style={authStyles.label}>Phone number</Text>
          <TextInput
            style={authStyles.input}
            value={phone}
            onChangeText={setPhone}
            placeholder="+675 7000 0000"
            placeholderTextColor={colors.muted}
            keyboardType="phone-pad"
            autoComplete="tel"
            textContentType="telephoneNumber"
            editable={!busy}
          />

          <Text style={authStyles.label}>Password</Text>
          <View style={authStyles.passwordRow}>
            <TextInput
              style={[authStyles.input, authStyles.passwordInput]}
              value={password}
              onChangeText={setPassword}
              placeholder="At least 8 characters"
              placeholderTextColor={colors.muted}
              secureTextEntry={!showPassword}
              autoCapitalize="none"
              autoComplete="new-password"
              textContentType="newPassword"
              editable={!busy}
            />
            <Pressable
              style={authStyles.showButton}
              onPress={() => setShowPassword(!showPassword)}
              accessibilityRole="button"
              accessibilityLabel={
                showPassword ? "Hide password" : "Show password"
              }
            >
              <Text style={authStyles.linkText}>
                {showPassword ? "Hide" : "Show"}
              </Text>
            </Pressable>
          </View>

          <Text style={authStyles.label}>Confirm password</Text>
          <TextInput
            style={authStyles.input}
            value={confirm}
            onChangeText={setConfirm}
            placeholder="Re-enter password"
            placeholderTextColor={colors.muted}
            secureTextEntry={!showPassword}
            autoCapitalize="none"
            autoComplete="new-password"
            textContentType="newPassword"
            editable={!busy}
            onSubmitEditing={onSignUp}
            returnKeyType="go"
          />

          <Pressable
            style={authStyles.checkboxRow}
            onPress={() => setAccepted(!accepted)}
            accessibilityRole="checkbox"
            accessibilityState={{ checked: accepted }}
          >
            <View
              style={[authStyles.checkbox, accepted && authStyles.checkboxOn]}
            >
              {accepted && <Text style={authStyles.checkboxTick}>✓</Text>}
            </View>
            <Text style={authStyles.checkboxLabel}>
              I accept the terms and privacy policy.
            </Text>
          </Pressable>

          {!!error && (
            <View
              style={[authStyles.errorBox, { marginTop: 16 }]}
              accessibilityRole="alert"
            >
              <Text style={authStyles.errorText}>{error}</Text>
            </View>
          )}

          <Pressable
            style={({ pressed }) => [
              authStyles.button,
              (pressed || busy) && { opacity: 0.8 },
            ]}
            onPress={onSignUp}
            disabled={busy}
            accessibilityRole="button"
          >
            {busy ? (
              <ActivityIndicator color={colors.white} />
            ) : (
              <Text style={authStyles.buttonText}>Create account</Text>
            )}
          </Pressable>

          <View style={authStyles.switchRow}>
            <Text style={authStyles.switchText}>Already have an account? </Text>
            <Pressable
              onPress={goToSignIn}
              accessibilityRole="link"
              hitSlop={10}
            >
              <Text style={authStyles.linkText}>Sign in</Text>
            </Pressable>
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  )
}
