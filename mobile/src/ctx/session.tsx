import type { Session } from "@supabase/supabase-js"
import {
  createContext,
  useContext,
  useEffect,
  useRef,
  useState,
  type ReactNode,
} from "react"
import { supabase } from "@/lib/supabase"

export type Profile = {
  full_name: string
  phone: string | null
  role: "admin" | "parent" | "driver"
}

type SessionState = {
  session: Session | null
  profile: Profile | null
  // True until we know whether someone is signed in
  loading: boolean
  // Shown on the sign-in screen, e.g. when a driver tries the parent app
  notice: string
  clearNotice: () => void
  signIn: (email: string, password: string) => Promise<string | null>
  signUp: (details: SignUpDetails) => Promise<SignUpResult>
  signOut: () => Promise<void>
}

export type SignUpDetails = {
  fullName: string
  email: string
  phone: string
  password: string
}

type SignUpResult = { error: string | null; needsConfirmation: boolean }

const SessionContext = createContext<SessionState | null>(null)

const friendlyError = (message: string) =>
  /invalid login credentials/i.test(message)
    ? "That email or password is incorrect."
    : /email not confirmed/i.test(message)
      ? "Please confirm your email first. Check your inbox for the link."
      : /rate limit/i.test(message)
        ? "Too many attempts. Please wait a minute and try again."
        : /network|fetch/i.test(message)
          ? "Could not reach the server. Check your internet connection."
          : message

export function SessionProvider({ children }: { children: ReactNode }) {
  const [session, setSession] = useState<Session | null>(null)
  const [profile, setProfile] = useState<Profile | null>(null)
  const [loading, setLoading] = useState(true)
  const [notice, setNotice] = useState("")

  const currentUserId = useRef<string | null>(null)

  // Follow Supabase login state (also restores a saved login on app start)
  useEffect(() => {
    const { data } = supabase.auth.onAuthStateChange((_event, next) => {
      const nextUserId = next?.user.id ?? null
      // A different user signed in: show loading until their profile loads
      if (nextUserId && nextUserId !== currentUserId.current) setLoading(true)
      currentUserId.current = nextUserId
      setSession(next)
      if (!next) {
        setProfile(null)
        setLoading(false)
      }
    })
    return () => data.subscription.unsubscribe()
  }, [])

  // Load the profile and make sure this account is a parent
  const userId = session?.user.id
  useEffect(() => {
    if (!userId) return
    let cancelled = false
    supabase
      .from("profiles")
      .select("full_name, phone, role")
      .eq("id", userId)
      .maybeSingle()
      .then(async ({ data, error }) => {
        if (cancelled) return
        if (error || !data) {
          setNotice(
            error
              ? `Could not load your profile: ${friendlyError(error.message)}`
              : "No profile was found for this account.",
          )
          await supabase.auth.signOut()
          return
        }
        if (data.role !== "parent") {
          setNotice(
            data.role === "driver"
              ? "This is a driver account. The parent app only accepts parent accounts."
              : "This is an admin account. Please use the Waylo web portal.",
          )
          await supabase.auth.signOut()
          return
        }
        setProfile(data as Profile)
        setLoading(false)
      })
    return () => {
      cancelled = true
    }
  }, [userId])

  const signIn = async (email: string, password: string) => {
    setNotice("")
    const { error } = await supabase.auth.signInWithPassword({
      email: email.trim(),
      password,
    })
    return error ? friendlyError(error.message) : null
  }

  // Creates a parent account. The database trigger makes the profile row
  // and only ever allows "parent" or "driver" (never "admin").
  const signUp = async ({ fullName, email, phone, password }: SignUpDetails) => {
    setNotice("")
    const { data, error } = await supabase.auth.signUp({
      email,
      password,
      options: { data: { full_name: fullName, phone, role: "parent" } },
    })
    if (error) return { error: friendlyError(error.message), needsConfirmation: false }
    // No session means Supabase sent a confirmation email first
    return { error: null, needsConfirmation: !data.session }
  }

  const signOut = async () => {
    await supabase.auth.signOut()
  }

  return (
    <SessionContext.Provider
      value={{
        session,
        profile,
        loading,
        notice,
        clearNotice: () => setNotice(""),
        signIn,
        signUp,
        signOut,
      }}
    >
      {children}
    </SessionContext.Provider>
  )
}

export function useSession() {
  const value = useContext(SessionContext)
  if (!value) throw new Error("useSession must be used inside SessionProvider")
  return value
}
