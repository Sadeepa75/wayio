import { Link } from "expo-router"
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
import { supabase } from "@/lib/supabase"
import { authStyles } from "@/lib/auth-styles"
import { colors } from "@/lib/theme"

export default function SignIn() {
  const { signIn, notice, clearNotice } = useSession()
  const [email, setEmail] = useState("")
  const [password, setPassword] = useState("")
  const [showPassword, setShowPassword] = useState(false)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState("")
  const [info, setInfo] = useState("")

  const message = error || notice

  const onSignIn = async () => {
    setError("")
    setInfo("")
    clearNotice()
    if (!email.trim() || !password) {
      setError("Please enter your email and password.")
      return
    }
    setBusy(true)
    const problem = await signIn(email, password)
    setBusy(false)
    // On success the app switches to the parent home automatically
    if (problem) setError(problem)
  }

  const onForgotPassword = async () => {
    setError("")
    setInfo("")
    clearNotice()
    if (!email.trim()) {
      setError("Enter your email above first, then tap Forgot password.")
      return
    }
    setBusy(true)
    const { error: resetError } = await supabase.auth.resetPasswordForEmail(
      email.trim(),
    )
    setBusy(false)
    if (resetError) setError(resetError.message)
    else setInfo("We've emailed you a link to reset your password.")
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
          <View style={authStyles.brand}>
            <View style={authStyles.logoMark}>
              <Text style={authStyles.logoMarkText}>W</Text>
            </View>
            <Text style={authStyles.logoText}>Waylo</Text>
          </View>

          <Text style={authStyles.eyebrow}>PARENT APP</Text>
          <Text style={authStyles.title}>Welcome back.</Text>
          <Text style={authStyles.subtitle}>
            A safe school day starts right here.
          </Text>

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

          <Text style={authStyles.label}>Password</Text>
          <View style={authStyles.passwordRow}>
            <TextInput
              style={[authStyles.input, authStyles.passwordInput]}
              value={password}
              onChangeText={setPassword}
              placeholder="Your password"
              placeholderTextColor={colors.muted}
              secureTextEntry={!showPassword}
              autoCapitalize="none"
              autoComplete="current-password"
              textContentType="password"
              editable={!busy}
              onSubmitEditing={onSignIn}
              returnKeyType="go"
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

          <Pressable
            onPress={onForgotPassword}
            disabled={busy}
            style={authStyles.forgot}
            accessibilityRole="button"
          >
            <Text style={authStyles.linkText}>Forgot password?</Text>
          </Pressable>

          {!!message && (
            <View style={authStyles.errorBox} accessibilityRole="alert">
              <Text style={authStyles.errorText}>{message}</Text>
            </View>
          )}
          {!!info && (
            <View style={authStyles.infoBox}>
              <Text style={authStyles.infoText}>{info}</Text>
            </View>
          )}

          <Pressable
            style={({ pressed }) => [
              authStyles.button,
              (pressed || busy) && { opacity: 0.8 },
            ]}
            onPress={onSignIn}
            disabled={busy}
            accessibilityRole="button"
          >
            {busy ? (
              <ActivityIndicator color={colors.white} />
            ) : (
              <Text style={authStyles.buttonText}>Sign in</Text>
            )}
          </Pressable>

          <View style={authStyles.switchRow}>
            <Text style={authStyles.switchText}>New to Waylo? </Text>
            <Link href="/sign-up" asChild>
              <Pressable accessibilityRole="link" hitSlop={10}>
                <Text style={authStyles.linkText}>Create an account</Text>
              </Pressable>
            </Link>
          </View>

          <Text style={authStyles.footer}>
            Their privacy. Your peace of mind.
          </Text>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  )
}
