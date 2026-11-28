import {
  useEffect,
  useRef,
  useState,
  type FormEvent,
  type ReactNode,
} from "react"
import { supabase } from "./lib/supabase"
import Icon from "./Icon"
import RouteMap from "./RouteMap"
import { initialData, adminNav, notices, stops, type RecordRow } from "./data"

type Role = "Admin" | "Parent" | "Driver"
// Set to true to bring back the Admin / Parent / Driver preview buttons
const SHOW_ROLE_SWITCHER = false
type ModalState = {
  title: string
  content: ReactNode
} | null
const initials = (name: string) =>
  name
    .split(" ")
    .map((n) => n[0])
    .slice(0, 2)
    .join("")
const label = (s: string) =>
  s.replace(/([A-Z])/g, " $1").replace(/^./, (c) => c.toUpperCase())

type BadgeProps = {
  children: ReactNode
  tone?: string
}
function Badge({ children, tone = "" }: BadgeProps) {
  const text = String(children).toLowerCase()
  const color =
    tone ||
    (/active|completed|available|paid|picked|resolved|present/.test(text) &&
    !/inactive/.test(text)
      ? "green"
      : /pending|delay|waiting|maintenance|acknowledged/.test(text)
        ? "amber"
        : /open|absent|inactive/.test(text)
          ? "red"
          : "blue")
  return (
    <span className={`badge ${color}`}>
      <i />
      {children}
    </span>
  )
}
function Avatar({
  name,
  size = "",
  color = "",
}: {
  name: string
  size?: string
  color?: string
}) {
  return <span className={`avatar ${size} ${color}`}>{initials(name)}</span>
}
function Button({
  children,
  onClick,
  kind = "primary",
  icon,
  type = "button",
  disabled = false,
}: {
  children: ReactNode
  onClick?: () => void
  kind?: string
  icon?: string
  type?: "button" | "submit"
  disabled?: boolean
}) {
  return (
    <button
      type={type}
      className={`btn ${kind}`}
      onClick={onClick}
      disabled={disabled}
    >
      {icon && <Icon name={icon} size={16} />}
      <span>{children}</span>
    </button>
  )
}
type FieldProps = {
  name: string
  children: ReactNode
}
function Field({ name, children }: FieldProps) {
  return (
    <label className="field">
      <span>{name}</span>
      {children}
    </label>
  )
}
function Empty({
  title,
  text,
  icon = "search",
}: {
  title: string
  text: string
  icon?: string
}) {
  return (
    <div className="empty">
      <span className="empty-icon">
        <Icon name={icon} size={28} />
      </span>
      <h3>{title}</h3>
      <p>{text}</p>
    </div>
  )
}
function CardHead({
  title,
  sub,
  action,
  onAction,
}: {
  title: string
  sub?: string
  action?: string
  onAction?: () => void
}) {
  return (
    <div className="card-head">
      <div>
        <h3>{title}</h3>
        {sub && <p>{sub}</p>}
      </div>
      {action && (
        <button className="text-button" onClick={onAction}>
          {action}
          <Icon name="arrow" size={14} />
        </button>
      )}
    </div>
  )
}

export default function App() {
  const [role, setRole] = useState<Role>("Admin")
  const [page, setPage] = useState("Dashboard")
  // "" = signed in and showing the app; anything else = an Auth screen stage
  const [auth, setAuth] = useState("Splash")
  const [userId, setUserId] = useState<string | null>(null)
  const [profileName, setProfileName] = useState("")
  // True while the user is finishing a password reset from an email link
  const recovering = useRef(
    typeof window !== "undefined" &&
      window.location.hash.includes("type=recovery"),
  )
  const [data, setData] = useState(initialData)
  const [modal, setModal] = useState<ModalState>(null)
  const [toast, setToast] = useState("")
  const [sidebar, setSidebar] = useState(false)
  const [globalSearch, setGlobalSearch] = useState("")
  const [tripState, setTripState] = useState("Ready")
  const [notificationsRead, setNotificationsRead] = useState(false)
  const [demoState, setDemoState] = useState("Connected")
  const [child, setChild] = useState("Daniel Williams")
  const [selectedStudent, setSelectedStudent] = useState("STU-001")
  const [permission, setPermission] = useState(false)
  const [sentNotices, setSentNotices] = useState<{
    title: string
    text: string
    time: string
    icon: string
    color: string
  }[]>([])

  useEffect(() => {
    if (toast) {
      const timer = setTimeout(() => setToast(""), 4200)
      return () => clearTimeout(timer)
    }
  }, [toast])
  const notify = (text: string) => setToast(text)

  // Keep track of who is signed in with Supabase
  useEffect(() => {
    const { data } = supabase.auth.onAuthStateChange((event, session) => {
      if (event === "PASSWORD_RECOVERY") {
        recovering.current = true
        setAuth("Reset Password")
      }
      if (session) {
        setUserId(session.user.id)
      } else {
        setUserId(null)
        setProfileName("")
        // If the app was open, go back to the welcome screen
        setAuth((prev) => (prev === "" ? "Welcome" : prev))
      }
    })
    return () => data.subscription.unsubscribe()
  }, [])

  // When someone signs in, load their role from the profiles table
  useEffect(() => {
    if (!userId) return
    let cancelled = false
    supabase
      .from("profiles")
      .select("full_name, role")
      .eq("id", userId)
      .maybeSingle()
      .then(({ data: profile, error }) => {
        if (cancelled) return
        if (error || !profile) {
          notify(
            error
              ? `Could not load your profile: ${error.message}`
              : "No profile was found for this account.",
          )
          supabase.auth.signOut()
          return
        }
        const nextRole = (profile.role.charAt(0).toUpperCase() +
          profile.role.slice(1)) as Role
        setRole(nextRole)
        setProfileName(profile.full_name)
        if (recovering.current) return
        setAuth("")
        setPage("Dashboard")
        notify(
          `Welcome${profile.full_name ? `, ${profile.full_name}` : ""}. Signed in as ${profile.role}.`,
        )
      })
    return () => {
      cancelled = true
    }
  }, [userId])

  const go = (next: string) => {
    setPage(next)
    setSidebar(false)
    setGlobalSearch("")
  }
  const switchRole = (next: Role) => {
    setRole(next)
    setAuth("")
    go("Dashboard")
    setDemoState("Connected")
  }
  const confirm = (
    title: string,
    text: string,
    action: () => void,
    danger = false,
  ) =>
    setModal({
      title,
      content: (
        <div className="confirm-body">
          <span className={`confirm-icon ${danger ? "danger" : ""}`}>
            <Icon name={danger ? "alert" : "shield"} size={28} />
          </span>
          <p>{text}</p>
          <div className="form-actions">
            <Button kind="secondary" onClick={() => setModal(null)}>
              Cancel
            </Button>
            <Button
              kind={danger ? "danger" : "primary"}
              onClick={() => {
                action()
                setModal(null)
              }}
            >
              Confirm
            </Button>
          </div>
        </div>
      ),
    })
  const logout = () =>
    confirm(
      "Sign out of Waylo?",
      "You'll need to sign in again to continue.",
      () => {
        supabase.auth.signOut()
        setAuth("Welcome")
        go("Dashboard")
      },
    )
  const call = (
    name = role === "Driver" ? "Sarah Williams" : "Michael Perera",
  ) =>
    setModal({
      title: `Call ${name}`,
      content: (
        <div className="confirm-body">
          <span className="confirm-icon">
            <Icon name="phone" size={28} />
          </span>
          <h3>+1 (555) {role === "Driver" ? "204-1023" : "301-2040"}</h3>
          <p>
            Demo contact preview. No call will be placed. Drivers should only
            use their phone when safely stopped.
          </p>
          <Button onClick={() => setModal(null)}>Done</Button>
        </div>
      ),
    })
  const editRecord = (section: string, row?: RecordRow) => {
    const fields = Object.keys(
      row || data[section]?.[0] || { name: "", status: "" },
    ).filter((k) => k !== "id")
    setModal({
      title: `${row ? "Edit" : "Add"} ${
        section === "Routes and Stops"
          ? "route"
          : section.toLowerCase().replace(/s$/, "")
      }`,
      content: (
        <RecordForm
          fields={fields}
          row={row}
          onSave={(values) => {
            setData((prev) => ({
              ...prev,
              [section]: row
                ? prev[section].map((r) =>
                    r.id === row.id ? { ...r, ...values } : r,
                  )
                : [
                    ...(prev[section] || []),
                    {
                      ...values,
                      id: `${section.slice(0, 3).toUpperCase()}-${Date.now().toString().slice(-5)}`,
                      name: values.name || "New record",
                    },
                  ],
            }))
            setModal(null)
            notify(
              `${row ? "Changes" : "New record"} saved to this demo session`,
            )
          }}
        />
      ),
    })
  }
  const details = (section: string, row: RecordRow) =>
    setModal({
      title:
        section === "Payments"
          ? `${
              row.status === "Paid" ? "Sample receipt" : "Payment details"
            } · ${row.id}`
          : row.name,
      content: (
        <div className="record-details">
          {Object.entries(row).map(([key, value]) => (
            <div key={key}>
              <span>{label(key)}</span>
              <strong>
                {key === "status" ? <Badge>{value}</Badge> : value}
              </strong>
            </div>
          ))}
          {section === "Routes and Stops" && (
            <>
              <RouteMap />
              <h4>Stop sequence</h4>
              {stops.map((s, i) => (
                <div key={s}>
                  <span>{String(i + 1).padStart(2, "0")}</span>
                  <strong>{s}</strong>
                </div>
              ))}
              <Button
                kind="secondary"
                icon="plus"
                onClick={() =>
                  setModal({
                    title: "Add route stop",
                    content: (
                      <RecordForm
                        fields={["name", "address", "sequence"]}
                        onSave={(values) => {
                          setData((prev) => ({
                            ...prev,
                            [section]: prev[section].map((r) =>
                              r.id === row.id
                                ? {
                                    ...r,
                                    stops: `${parseInt(r.stops) + 1} stops`,
                                    lastStop: values.name,
                                  }
                                : r,
                            ),
                          }))
                          setModal(null)
                          notify("Route stop added to this session")
                        }}
                      />
                    ),
                  })
                }
              >
                Add stop
              </Button>
            </>
          )}
          {section === "Payments" && (
            <p className="info-note">
              Sample record only. No real payment has been processed.
            </p>
          )}
          <Button kind="secondary" onClick={() => editRecord(section, row)}>
            Edit details
          </Button>
        </div>
      ),
    })
  const assignment = (driver?: RecordRow) =>
    setModal({
      title: "Create an assignment",
      content: (
        <AssignmentForm
          data={data}
          driver={driver}
          onSave={(values) => {
            setData((prev) => ({
              ...prev,
              Drivers: prev.Drivers.map((d) =>
                d.name === values.driver
                  ? { ...d, vehicle: values.vehicle, route: values.route }
                  : d,
              ),
              Vehicles: prev.Vehicles.map((v) =>
                v.id === values.vehicle
                  ? { ...v, driver: values.driver, route: values.route }
                  : v,
              ),
              Students: prev.Students.map((s) =>
                s.name === values.student
                  ? {
                      ...s,
                      vehicle: values.vehicle,
                      pickup: values.pickup,
                      dropoff: values.dropoff,
                    }
                  : s,
              ),
              Assignments: [
                ...(prev.Assignments || []),
                {
                  id: `ASN-${Date.now().toString().slice(-5)}`,
                  name: values.student,
                  ...values,
                  status: "Active",
                },
              ],
            }))
            setModal(null)
            notify("Driver, vehicle, route and student assignment saved")
          }}
        />
      ),
    })
  const visibleStudents =
    role === "Parent"
      ? data.Students.filter((s) => s.parent === "Sarah Williams")
      : data.Students.filter((s) => s.vehicle === "VAN-012")
  const currentStudent =
    visibleStudents.find((s) => s.id === selectedStudent) || visibleStudents[0]
  const openStudent = (student: RecordRow) => {
    setSelectedStudent(student.id)
    go("Student Details")
  }
  const updateAttendance = (student: RecordRow, status: string) =>
    confirm(
      `${
        status === "Absent" ? "Mark absent" : `Confirm ${status.toLowerCase()}`
      }?`,
      `${student.name} · ${
        status === "Dropped off" ? student.dropoff : student.pickup
      }. A simulated attendance event and parent notification will be recorded.`,
      () => {
        setData((prev) => ({
          ...prev,
          Students: prev.Students.map((s) =>
            s.id === student.id
              ? {
                  ...s,
                  status,
                  recordedAt: new Date().toLocaleTimeString([], {
                    hour: "2-digit",
                    minute: "2-digit",
                  }),
                }
              : s,
          ),
        }))
        notify(`${student.name}: ${status}. Demo parent notification created.`)
      },
    )
  const startTrip = () => {
    setTripState("Active")
    go("Active Trip")
    setPermission(true)
    notify("Demo trip started. Simulated GPS sharing is active.")
  }
  const endTrip = () =>
    confirm(
      "End this trip?",
      "Confirm that every student has safely left the vehicle. Simulated GPS sharing will stop and the trip will be marked completed.",
      () => {
        setTripState("Completed")
        go("Trip Summary")
        notify("Trip completed. Simulated GPS sharing stopped.")
      },
    )
  const emergencyForm = (
    <EmergencyForm
      role={role}
      onSubmit={(values) =>
        confirm(
          "Send emergency alert?",
          "This is a demonstration only and does not contact emergency services. In a real emergency, call your local emergency number.",
          () => {
            setData((prev) => ({
              ...prev,
              "Emergency Alerts": [
                {
                  id: `ALT-${Date.now().toString().slice(-5)}`,
                  name: values.type,
                  reporter:
                    role === "Driver" ? "Michael Perera" : "Sarah Williams",
                  trip: "TRP-1048",
                  location: "Maple Avenue",
                  time: "Just now",
                  status: "Open",
                  description: values.description,
                },
                ...prev["Emergency Alerts"],
              ],
            }))
            notify("Demo emergency submitted to the administrator.")
            go("Dashboard")
          },
          true,
        )
      }
    />
  )

  const navMobile =
    role === "Parent"
      ? [
          ["Dashboard", "Home", "home"],
          ["Track Van", "Track van", "pin"],
          ["Children", "Children", "users"],
          ["Messages", "Messages", "message"],
          ["Profile", "Profile", "user"],
        ]
      : [
          ["Dashboard", "Dashboard", "grid"],
          ["My Route", "My route", "route"],
          ["Students", "Students", "users"],
          ["Messages", "Messages", "message"],
          ["Profile", "Profile", "user"],
        ]

  return (
    <div className={`application ${role !== "Admin" ? "mobile-mode" : ""}`}>
      <div className="prototype-bar">
        <span>
          <span className="prototype-dot" /> INTERACTIVE PROTOTYPE{" "}
          <span className="prototype-separator">/</span>{" "}
          <span className="demo-label">
            {userId
              ? `Signed in${profileName ? ` as ${profileName}` : ""} · ${role}`
              : "Sample data · sign in to continue"}
          </span>
        </span>
        {/* Role preview switcher: disabled now that real logins decide the role */}
        {SHOW_ROLE_SWITCHER && (
        <div className="role-switch" aria-label="Preview role">
          {(["Admin", "Parent", "Driver"] as Role[]).map((r) => (
            <button
              key={r}
              onClick={() => switchRole(r)}
              className={r === role ? "selected" : ""}
            >
              <Icon
                name={r === "Admin" ? "grid" : r === "Parent" ? "user" : "bus"}
                size={13}
              />
              {r}
              <span className="role-suffix">
                {r === "Admin" ? " portal" : " app"}
              </span>
            </button>
          ))}
        </div>
        )}
        {userId && !auth && (
          <button className="prototype-auth" onClick={logout}>
            Sign out <Icon name="logout" size={12} />
          </button>
        )}
      </div>
      {auth ? (
        <Auth
          role={role}
          stage={auth}
          setStage={setAuth}
          setRole={setRole}
          onPasswordReset={() => {
            recovering.current = false
            // Clear the recovery token from the address bar
            window.history.replaceState(null, "", window.location.pathname)
          }}
        />
      ) : role === "Admin" ? (
        <div className="admin-layout">
          {sidebar && (
            <div className="sidebar-scrim" onClick={() => setSidebar(false)} />
          )}
          <aside className={`sidebar ${sidebar ? "open" : ""}`}>
            <Logo />
            <div className="workspace-switch">
              <span className="workspace-icon">
                <Icon name="school" size={19} />
              </span>
              <div>
                <strong>Green Valley School</strong>
                <small>School workspace</small>
              </div>
              <Icon name="down" size={14} />
            </div>
            <p className="nav-label">WORKSPACE</p>
            <nav aria-label="Administration">
              {adminNav
                .filter(([name]) =>
                  [
                    "Dashboard",
                    "Students",
                    "Drivers",
                    "Vehicles",
                    "Routes and Stops",
                    "Live Trips",
                  ].includes(name),
                )
                .map(([name, icon]) => (
                  <button
                    key={name}
                    className={`sidebar-link ${page === name ? "active" : ""}`}
                    onClick={() => go(name)}
                  >
                    <Icon name={icon} size={18} />
                    <span>
                      {name === "Routes and Stops" ? "Routes & stops" : name}
                    </span>
                  </button>
                ))}
              <details className="more-navigation">
                <summary>
                  More tools
                  <Icon name="down" size={14} />
                </summary>
                {adminNav
                  .filter(
                    ([name]) =>
                      ![
                        "Dashboard",
                        "Students",
                        "Drivers",
                        "Vehicles",
                        "Routes and Stops",
                        "Live Trips",
                      ].includes(name),
                  )
                  .map(([name, icon]) => (
                    <button
                      key={name}
                      className={`sidebar-link ${
                        page === name ? "active" : ""
                      }`}
                      onClick={() => go(name)}
                    >
                      <Icon name={icon} size={18} />
                      <span>{name}</span>
                      {name === "Emergency Alerts" && (
                        <span className="alert-count">
                          {
                            data["Emergency Alerts"].filter(
                              (alert) => alert.status !== "Resolved",
                            ).length
                          }
                        </span>
                      )}
                    </button>
                  ))}
              </details>
            </nav>
            <div className="sidebar-bottom">
              <div className="help-card">
                <span className="help-card-icon">
                  <Icon name="shield" size={21} />
                </span>
                <strong>A safer journey, together.</strong>
                <p>We’re here when you need us.</p>
                <button
                  onClick={() =>
                    setModal({
                      title: "Waylo support",
                      content: (
                        <div className="confirm-body">
                          <Icon name="help" size={36} />
                          <h3>How can we help?</h3>
                          <p>
                            For this prototype, contact options are
                            demonstrations. In production, your school transport
                            team can help with routes, accounts and student
                            safety.
                          </p>
                          <Button
                            onClick={() => {
                              setModal(null)
                              notify("Demo support request received")
                            }}
                          >
                            Request support
                          </Button>
                        </div>
                      ),
                    })
                  }
                >
                  Contact support <Icon name="arrow" size={13} />
                </button>
              </div>
              <button className="admin-profile" onClick={() => go("Settings")}>
                <Avatar name="Alex Morgan" size="small" />
                <span>
                  <strong>Alex Morgan</strong>
                  <small>Administrator</small>
                </span>
                <Icon name="settings" size={17} />
              </button>
            </div>
          </aside>
          <div className="main-workspace">
            <header className="topbar">
              <div className="breadcrumb">
                <button
                  className="mobile-menu icon-btn"
                  aria-label="Open navigation"
                  onClick={() => setSidebar(true)}
                >
                  <Icon name="menu" />
                </button>
                <span>Workspace</span>
                <Icon name="chevron" size={13} />
                <strong>{page}</strong>
              </div>
              <div className="topbar-actions">
                <div className="global-search">
                  <Icon name="search" size={16} />
                  <input
                    aria-label="Search workspace"
                    placeholder="Search anything..."
                    value={globalSearch}
                    onChange={(e) => setGlobalSearch(e.target.value)}
                  />
                  <kbd>⌘ K</kbd>
                </div>
                <span className="topbar-divider" />
                <button
                  className="icon-btn"
                  aria-label="Help"
                  onClick={() => {
                    setModal({
                      title: "Explore the Waylo prototype",
                      content: (
                        <div className="confirm-body">
                          <p>
                            Use the top role switcher to explore the parent and
                            driver apps. Admin records can be added, edited and
                            assigned in this session. All locations, accounts,
                            payments and notifications are simulated.
                          </p>
                          <Button onClick={() => setModal(null)}>Got it</Button>
                        </div>
                      ),
                    })
                  }}
                >
                  <Icon name="help" size={19} />
                </button>
                <button
                  className="icon-btn notification-bell"
                  aria-label="View notifications"
                  onClick={() => go("Notifications")}
                >
                  <Icon name="bell" size={19} />
                  {!notificationsRead && <i />}
                </button>
                <Avatar name="Alex Morgan" size="small" />
              </div>
            </header>
            <main className="admin-content">
              {globalSearch ? (
                <section>
                  <div className="page-heading">
                    <div>
                      <span className="eyebrow">WORKSPACE SEARCH</span>
                      <h1>Search results</h1>
                      <p>Results for “{globalSearch}”</p>
                    </div>
                    <Button
                      kind="secondary"
                      onClick={() => setGlobalSearch("")}
                    >
                      Clear search
                    </Button>
                  </div>
                  {Object.entries(data)
                    .filter(([, rows]) =>
                      rows.some((r) =>
                        Object.values(r).some((v) =>
                          v.toLowerCase().includes(globalSearch.toLowerCase()),
                        ),
                      ),
                    )
                    .map(([section, rows]) => (
                      <section className="panel search-results" key={section}>
                        <CardHead title={section} />
                        {rows
                          .filter((r) =>
                            Object.values(r).some((v) =>
                              v.toLowerCase().includes(
                                globalSearch.toLowerCase(),
                              ),
                            ),
                          )
                          .map((row) => (
                            <button
                              className="list-link"
                              key={row.id}
                              onClick={() => {
                                setGlobalSearch("")
                                go(section)
                                details(section, row)
                              }}
                            >
                              <span>
                                {row.name}
                                <small>{row.id}</small>
                              </span>
                              <Icon name="arrow" size={16} />
                            </button>
                          ))}
                      </section>
                    ))}
                  {!Object.values(data)
                    .flat()
                    .some((r) =>
                      Object.values(r).some((v) =>
                        v.toLowerCase().includes(globalSearch.toLowerCase()),
                      ),
                    ) && (
                    <Empty
                      title="No results found"
                      text="Try a student, driver, vehicle or route name."
                    />
                  )}
                </section>
              ) : page === "Dashboard" ? (
                <AdminDashboard
                  data={data}
                  go={go}
                  onDetails={details}
                  onAssign={() => assignment()}
                  onAlert={() => go("Emergency Alerts")}
                />
              ) : page === "Assignments" ? (
                <>
                  <PageHeading
                    title="Assignments"
                    text="The right students, drivers and vehicles. All connected."
                    action="New assignment"
                    onAction={() => assignment()}
                  />
                  <div className="assignment-banner">
                    <span className="big-icon">
                      <Icon name="shield" size={30} />
                    </span>
                    <div>
                      <h3>Every safe journey starts with a clear plan.</h3>
                      <p>
                        Manage driver–vehicle and student–route relationships in
                        one place.
                      </p>
                    </div>
                    <Badge>All assignments synced</Badge>
                  </div>
                  <DataTable
                    title="Current assignments"
                    rows={data.Drivers}
                    onView={(r) => details("Drivers", r)}
                    onEdit={(r) => assignment(r)}
                    actionLabel="Assign vehicle"
                  />
                  {data.Assignments && (
                    <DataTable
                      title="Assignment history · this session"
                      rows={data.Assignments}
                      onView={(r) => details("Assignments", r)}
                      onEdit={(r) => assignment()}
                    />
                  )}
                </>
              ) : page === "Notifications" ? (
                <>
                  <PageHeading
                    title="Notifications"
                    text="Keep your school community informed, every step of the way."
                    action="Compose notification"
                    onAction={() =>
                      setModal({
                        title: "Send a notification",
                        content: (
                          <NotificationForm
                            onSend={(values) => {
                              setSentNotices((previous) => [
                                {
                                  title: values.title,
                                  text: `${values.message} · To: ${values.audience}`,
                                  time: "Just now · Demo sent",
                                  icon: "bell",
                                  color: "blue",
                                },
                                ...previous,
                              ])
                              setNotificationsRead(false)
                              setModal(null)
                              notify(
                                `Demo notification queued for ${values.audience.toLowerCase()}`,
                              )
                            }}
                          />
                        ),
                      })
                    }
                  />
                  <NotificationPanel
                    extra={sentNotices}
                    read={notificationsRead}
                    onRead={() => {
                      setNotificationsRead(true)
                      notify("All notifications marked as read")
                    }}
                  />
                </>
              ) : page === "Reports" ? (
                <Reports
                  onExport={(format) => exportReport(data, format, notify)}
                />
              ) : page === "Settings" ? (
                <>
                  <PageHeading
                    title="System settings"
                    text="Manage your workspace, security and preferences."
                  />
                  <Settings
                    role={role}
                    onSave={() =>
                      notify("Preferences saved for this demo session")
                    }
                    onLogout={logout}
                  />
                </>
              ) : (
                <>
                  <PageHeading
                    title={
                      page === "Live Trips" ? "Live trip monitoring" : page
                    }
                    text={sectionDescription(page)}
                    action={
                      [
                        "Parents",
                        "Drivers",
                        "Students",
                        "Vehicles",
                        "Routes and Stops",
                      ].includes(page)
                        ? `Add ${
                            page === "Routes and Stops"
                              ? "route"
                              : page.toLowerCase().replace(/s$/, "")
                          }`
                        : undefined
                    }
                    onAction={() => editRecord(page)}
                  />
                  {page === "Live Trips" && (
                    <section className="panel monitoring-map">
                      <CardHead
                        title="Your fleet, in real time"
                        sub="12 active vehicles · Simulated GPS data"
                      />
                      <RouteMap
                        full
                        multiple
                        onVan={() =>
                          details("Live Trips", data["Live Trips"][0])
                        }
                      />
                    </section>
                  )}
                  {page === "Payments" && (
                    <div className="three-metrics">
                      {[
                        ["Collected this month", "$18,240", "green"],
                        ["Outstanding balance", "$2,160", "amber"],
                        ["Collection rate", "89.4%", "blue"],
                      ].map(([title, value, tone]) => (
                        <div className="panel simple-metric" key={title}>
                          <span>{title}</span>
                          <strong>{value}</strong>
                          <Badge tone={tone}>May 2025</Badge>
                        </div>
                      ))}
                    </div>
                  )}
                  {page === "Emergency Alerts" && (
                    <div className="alert-banner">
                      <Icon name="alert" size={21} />
                      <div>
                        <strong>Every alert deserves your attention.</strong>
                        <p>
                          {
                            data["Emergency Alerts"].filter(
                              (r) => r.status !== "Resolved",
                            ).length
                          }{" "}
                          unresolved demo alerts. This prototype does not
                          contact emergency services.
                        </p>
                      </div>
                    </div>
                  )}
                  <DataTable
                    key={page}
                    title={
                      page === "Live Trips"
                        ? "Today's trips"
                        : `All ${page.toLowerCase()}`
                    }
                    rows={data[page] || []}
                    onView={(r) => details(page, r)}
                    onEdit={(r) => editRecord(page, r)}
                    actionLabel={
                      page === "Drivers"
                        ? "Assign vehicle"
                        : page === "Emergency Alerts"
                          ? "Update status"
                          : "Edit"
                    }
                    onAction={
                      page === "Drivers"
                        ? (r) => assignment(r)
                        : page === "Emergency Alerts"
                          ? (r) =>
                              confirm(
                                `${
                                  r.status === "Open"
                                    ? "Acknowledge"
                                    : "Resolve"
                                } alert?`,
                                `${r.name} reported by ${r.reporter}.`,
                                () => {
                                  setData((prev) => ({
                                    ...prev,
                                    [page]: prev[page].map((a) =>
                                      a.id === r.id
                                        ? {
                                            ...a,
                                            status:
                                              r.status === "Open"
                                                ? "Acknowledged"
                                                : "Resolved",
                                          }
                                        : a,
                                    ),
                                  }))
                                  notify("Emergency status updated")
                                },
                              )
                          : undefined
                    }
                  />
                </>
              )}
              <footer className="workspace-footer">
                <span>© 2025 Waylo. Every journey matters.</span>
                <span>
                  <i className="live-dot" /> All systems operational{" "}
                  <span className="footer-demo">· Demo environment</span>
                </span>
              </footer>
            </main>
          </div>
        </div>
      ) : (
        <div className="mobile-presentation">
          <div className="mobile-context">
            <Logo />
            <span className="eyebrow">{role.toUpperCase()} EXPERIENCE</span>
            <h1>
              {role === "Parent" ? (
                <>
                  Peace of mind.
                  <br />
                  Every school day.
                </>
              ) : (
                <>
                  A safer route.
                  <br />A smoother day.
                </>
              )}
            </h1>
            <p>
              {role === "Parent"
                ? "From your doorstep to their classroom, stay connected to every little journey."
                : "Your route, your students, and everything you need for a confident journey."}
            </p>
            <div className="context-chips">
              <span>
                <Icon name="shield" size={16} />
                Private by design
              </span>
              <span>
                <Icon name="pin" size={16} />
                Simulated tracking
              </span>
            </div>
            <div className="preview-controls">
              <label>
                Preview connection state
                <select
                  value={demoState}
                  onChange={(e) => setDemoState(e.target.value)}
                >
                  {[
                    "Connected",
                    "GPS unavailable",
                    "Internet disconnected",
                    "No active trip",
                    "Loading trip data",
                    "Empty dashboard",
                  ].map((s) => (
                    <option key={s}>{s}</option>
                  ))}
                </select>
              </label>
              <small>All changes are in-memory and reset on refresh.</small>
            </div>
          </div>
          <section
            className="phone-shell"
            aria-label={`${role} application preview`}
          >
            <div className="status-bar">
              <strong>9:41</strong>
              <span>
                <Icon name="wifi" size={15} />
                <span className="battery" />
              </span>
            </div>
            <div className="mobile-top">
              <Logo compact />
              <div>
                <span className="mobile-role">{role} app</span>
                <button
                  className="icon-btn notification-bell"
                  aria-label="Notifications"
                  onClick={() => go("Notifications")}
                >
                  <Icon name="bell" />
                  {!notificationsRead && <i />}
                </button>
              </div>
            </div>
            <main className="mobile-content" key={`${role}-${page}`}>
              {demoState === "Internet disconnected" && (
                <div className="connection-warning">
                  <Icon name="wifi" size={16} />
                  <span>You're offline. Showing sample cached data.</span>
                  <button onClick={() => setDemoState("Connected")}>
                    Retry
                  </button>
                </div>
              )}
              {![
                "Dashboard",
                "Track Van",
                "My Route",
                "Children",
                "Students",
                "Messages",
                "Profile",
              ].includes(page) && (
                <button
                  className="back-link"
                  onClick={() =>
                    go(
                      page === "Student Details"
                        ? role === "Parent"
                          ? "Children"
                          : "Students"
                        : "Dashboard",
                    )
                  }
                >
                  <Icon name="arrow" size={15} />
                  Back
                </button>
              )}
              {demoState === "Loading trip data" ? (
                <div className="loading-state">
                  <span className="spinner" />
                  <h3>Getting your journey ready</h3>
                  <p>Loading simulated trip data…</p>
                  <Button
                    kind="secondary"
                    onClick={() => setDemoState("Connected")}
                  >
                    Finish loading
                  </Button>
                </div>
              ) : demoState === "Empty dashboard" && page === "Dashboard" ? (
                <>
                  <Empty
                    title={
                      role === "Parent"
                        ? "Your journey starts here"
                        : "No route assigned yet"
                    }
                    text={
                      role === "Parent"
                        ? "Add your child to connect with your school transport."
                        : "Your administrator will assign a vehicle and route."
                    }
                    icon="bus"
                  />
                  <Button
                    onClick={() =>
                      go(role === "Parent" ? "Add Child" : "Profile")
                    }
                  >
                    {role === "Parent"
                      ? "Add your first child"
                      : "View profile"}
                  </Button>
                </>
              ) : page === "Dashboard" && role === "Parent" ? (
                <ParentHome
                  student={
                    visibleStudents.find((s) => s.name === child) ||
                    visibleStudents[0]
                  }
                  students={visibleStudents}
                  selectChild={setChild}
                  go={go}
                  call={() => call()}
                  noTrip={demoState === "No active trip"}
                />
              ) : page === "Dashboard" && role === "Driver" ? (
                <DriverHome
                  tripState={tripState}
                  students={visibleStudents}
                  go={go}
                  endTrip={endTrip}
                />
              ) : ["Track Van", "My Route"].includes(page) ? (
                <>
                  <MobileHeading
                    title={role === "Parent" ? "Track van" : "My route"}
                    sub="Green Valley Express · Morning route"
                  />
                  {demoState === "No active trip" ||
                  (role === "Driver" && tripState !== "Active") ? (
                    <>
                      <Empty
                        title="No active trip"
                        text="Live GPS is shared only during an active trip."
                        icon="pin"
                      />
                      <Button
                        onClick={() =>
                          go(role === "Driver" ? "Start Trip" : "Trip History")
                        }
                      >
                        {role === "Driver"
                          ? "Prepare your trip"
                          : "View trip history"}
                      </Button>
                    </>
                  ) : (
                    <>
                      <div className="mobile-map">
                        <RouteMap
                          full
                          unavailable={demoState === "GPS unavailable"}
                          onVan={() => go("Driver Details")}
                        />
                      </div>
                      <div className="mobile-card tracking-info">
                        <div className="split">
                          <Badge>In progress</Badge>
                          <span className="tiny muted">
                            Updated just now · Mock
                          </span>
                        </div>
                        <div className="eta-main">
                          <div>
                            <small>Arriving at your stop</small>
                            <strong>
                              7:35 <span>AM</span>
                            </strong>
                          </div>
                          <span className="eta-minutes">
                            8<small>minutes</small>
                          </span>
                        </div>
                        <div className="route-address">
                          <Icon name="pin" size={18} />
                          <span>
                            42 Maple Avenue{" "}
                            <small>2.4 km remaining · Light traffic</small>
                          </span>
                        </div>
                        <Button
                          onClick={() => go("Estimated Arrival")}
                          kind="secondary"
                          icon="clock"
                        >
                          View arrival details
                        </Button>
                      </div>
                      <DriverCard
                        onView={() => go("Driver Details")}
                        call={() => call()}
                      />
                      <div className="two-buttons">
                        <Button
                          kind="secondary"
                          icon="refresh"
                          onClick={() => {
                            setDemoState("Connected")
                            notify("Simulated location refreshed just now")
                          }}
                        >
                          Refresh
                        </Button>
                        <Button icon="message" onClick={() => go("Messages")}>
                          Message
                        </Button>
                      </div>
                      {role === "Driver" && (
                        <Button
                          icon="navigation"
                          onClick={() =>
                            notify(
                              "Demo navigation: continue along Maple Avenue for 1.2 km",
                            )
                          }
                        >
                          Preview directions
                        </Button>
                      )}
                    </>
                  )}
                  <StopList />
                </>
              ) : page === "Estimated Arrival" ? (
                <>
                  <MobileHeading
                    title="Arrival time"
                    sub={`${child} · Morning pickup`}
                  />
                  <div className="mobile-card">
                    <Badge>On schedule</Badge>
                    <div className="large-time">
                      7:35 <span>AM</span>
                    </div>
                    <p className="muted">Estimated pickup · 42 Maple Avenue</p>
                    <div className="progress">
                      <i style={{ width: "64%" }} />
                    </div>
                    <p className="tiny muted">64% of the route completed</p>
                  </div>
                  <InfoList
                    values={{
                      "Current location": "Maple Avenue & Cedar Road",
                      "School arrival": "7:55 AM",
                      "Distance remaining": "2.4 km",
                      Traffic: "Light traffic · No delays",
                    }}
                  />
                  <Button onClick={() => go("Driver Details")}>
                    View driver details
                  </Button>
                  <Button kind="secondary" onClick={() => go("Track Van")}>
                    Back to live map
                  </Button>
                </>
              ) : ["Children", "Students"].includes(page) ? (
                <StudentList
                  role={role}
                  students={visibleStudents}
                  open={openStudent}
                  onAdd={() => go("Add Child")}
                  onEdit={(s) => {
                    setSelectedStudent(s.id)
                    go("Edit Child")
                  }}
                />
              ) : ["Add Child", "Edit Child"].includes(page) ? (
                <>
                  <MobileHeading
                    title={
                      page === "Add Child" ? "Add child" : "Edit child details"
                    }
                    sub="Your child's information stays private."
                  />
                  <StudentForm
                    student={page === "Edit Child" ? currentStudent : undefined}
                    onSave={(values) => {
                      let id =
                        page === "Edit Child"
                          ? currentStudent?.id
                          : `STU-${Date.now().toString().slice(-5)}`
                      setData((prev) => ({
                        ...prev,
                        Students:
                          page === "Edit Child"
                            ? prev.Students.map((s) =>
                                s.id === id ? { ...s, ...values } : s,
                              )
                            : [
                                ...prev.Students,
                                {
                                  ...values,
                                  id: id!,
                                  name: values.name,
                                  parent: "Sarah Williams",
                                  vehicle: "Unassigned",
                                  status: "Waiting",
                                },
                              ],
                      }))
                      setSelectedStudent(id!)
                      setChild(values.name)
                      go("Student Details")
                      notify("Child details saved in this demo session")
                    }}
                  />
                </>
              ) : page === "Student Details" && currentStudent ? (
                <>
                  <div className="student-detail-hero">
                    <Avatar name={currentStudent.name} size="large" />
                    <h2>{currentStudent.name}</h2>
                    <p>
                      {currentStudent.grade} · {currentStudent.school}
                    </p>
                    <Badge>{currentStudent.status}</Badge>
                  </div>
                  <InfoList
                    values={{
                      School: currentStudent.school,
                      Grade: currentStudent.grade,
                      Address: currentStudent.pickup,
                      "Emergency contact": "+1 (555) 204-1023",
                      Parent: currentStudent.parent,
                      Driver: "Michael Perera",
                      Vehicle: currentStudent.vehicle,
                      "Pickup stop": currentStudent.pickup,
                      "Drop-off stop": currentStudent.dropoff,
                      ...(currentStudent.recordedAt
                        ? { "Last attendance event": currentStudent.recordedAt }
                        : {}),
                    }}
                  />
                  {role === "Parent" ? (
                    <>
                      <Button onClick={() => go("Edit Child")} kind="secondary">
                        Edit child details
                      </Button>
                      <Button onClick={() => go("Attendance")}>
                        View attendance
                      </Button>
                    </>
                  ) : (
                    <>
                      <div className="two-buttons">
                        <Button
                          icon="phone"
                          onClick={() => call(currentStudent.parent)}
                        >
                          Call parent
                        </Button>
                        <Button
                          kind="secondary"
                          icon="message"
                          onClick={() => go("Messages")}
                        >
                          Message
                        </Button>
                      </div>
                      {tripState === "Active" && (
                        <AttendanceActions
                          student={currentStudent}
                          onUpdate={updateAttendance}
                        />
                      )}
                    </>
                  )}
                </>
              ) : page === "Driver Details" ? (
                <>
                  <div className="student-detail-hero">
                    <Avatar name="Michael Perera" size="large" color="teal" />
                    <h2>Michael Perera</h2>
                    <p>Your school transport partner</p>
                    <Badge>Verified driver</Badge>
                  </div>
                  <InfoList
                    values={{
                      Phone: "+1 (555) 301-2040",
                      Vehicle: "Toyota HiAce · 16 seats",
                      Registration: "WP CAB-2345",
                      "Van number": "VAN-012",
                      Route: "Green Valley Express",
                      Availability: "On trip",
                      Experience: "8 years · School transport",
                    }}
                  />
                  <div className="two-buttons">
                    <Button icon="phone" onClick={() => call()}>
                      Call driver
                    </Button>
                    <Button
                      kind="secondary"
                      icon="message"
                      onClick={() => go("Messages")}
                    >
                      Message
                    </Button>
                  </div>
                </>
              ) : page === "Messages" ? (
                <Chat
                  key={selectedStudent}
                  role={role}
                  parent={currentStudent?.parent}
                  student={currentStudent?.name}
                  notify={notify}
                  call={() =>
                    call(role === "Driver" ? currentStudent?.parent : undefined)
                  }
                  empty={demoState === "Empty dashboard"}
                />
              ) : page === "Notifications" ? (
                <>
                  <MobileHeading
                    title="Your updates"
                    sub="Little updates. A lot of peace of mind."
                  />
                  <NotificationPanel
                    read={notificationsRead}
                    onRead={() => {
                      setNotificationsRead(true)
                      notify("All updates marked as read")
                    }}
                    mobile
                  />
                </>
              ) : page === "Profile" ? (
                <>
                  <MobileHeading
                    title="My profile"
                    sub="Your details, preferences and peace of mind."
                  />
                  <div className="profile-summary">
                    <Avatar
                      name={
                        role === "Parent" ? "Sarah Williams" : "Michael Perera"
                      }
                      size="large"
                    />
                    <h2>
                      {role === "Parent" ? "Sarah Williams" : "Michael Perera"}
                    </h2>
                    <Badge>
                      {role === "Parent"
                        ? "Verified parent"
                        : "Verified driver"}
                    </Badge>
                  </div>
                  <div className="mobile-card menu-list">
                    {(role === "Parent"
                      ? [
                          ["Children", "users", "My children"],
                          ["Trip History", "calendar", "Trip history"],
                          ["Attendance", "check", "Student attendance"],
                          ["Payments", "card", "Transport payments"],
                          ["Feedback", "star", "Share feedback"],
                        ]
                      : [
                          ["Students", "users", "Assigned students"],
                          ["Contacts", "phone", "Parent contacts"],
                          ["Trip History", "calendar", "My trip history"],
                          ["My Route", "route", "Assigned route"],
                        ]
                    ).map(([next, icon, name]) => (
                      <button key={next} onClick={() => go(next)}>
                        <Icon name={icon} size={19} />
                        <span>{name}</span>
                        <Icon name="chevron" size={15} />
                      </button>
                    ))}
                  </div>
                  <Settings
                    role={role}
                    onSave={() =>
                      notify("Profile preferences saved in this session")
                    }
                    onLogout={logout}
                  />
                  <Button
                    kind="danger-light"
                    icon="alert"
                    onClick={() => go("Emergency")}
                  >
                    Report an emergency
                  </Button>
                </>
              ) : page === "Trip History" ? (
                <TripHistory
                  role={role}
                  students={visibleStudents}
                  onView={(r) => details("Trip History", r)}
                  completed={tripState === "Completed"}
                />
              ) : page === "Attendance" ? (
                <Attendance student={currentStudent?.name || child} />
              ) : page === "Payments" ? (
                <ParentPayments
                  payments={data.Payments.filter((p) => p.name === child)}
                  onReceipt={(r) => details("Payments", r)}
                  onPay={() => go("Payment Details")}
                />
              ) : page === "Payment Details" ? (
                <PaymentDemo onDone={() => go("Payments")} notify={notify} />
              ) : page === "Feedback" ? (
                <>
                  <MobileHeading
                    title="How was the journey?"
                    sub="Your feedback helps make every ride better."
                  />
                  <FeedbackForm
                    onSave={(values) => {
                      setData((prev) => ({
                        ...prev,
                        Feedback: [
                          {
                            ...values,
                            id: `FB-${Date.now().toString().slice(-4)}`,
                            name: "Sarah Williams",
                            date: "Just now",
                            status: "New",
                          },
                          ...prev.Feedback,
                        ],
                      }))
                      notify(
                        "Thank you. Your demo feedback has been submitted.",
                      )
                      go("Profile")
                    }}
                  />
                </>
              ) : page === "Emergency" ? (
                <>
                  <MobileHeading
                    title="We're here to help"
                    sub="Use this form to report a transport concern."
                  />
                  <div className="alert-banner">
                    <Icon name="alert" size={24} />
                    <p>
                      In immediate danger? Call your local emergency number.
                      This demo does not notify real responders.
                    </p>
                  </div>
                  {emergencyForm}
                  <Button kind="secondary" icon="phone" onClick={() => call()}>
                    Contact {role === "Driver" ? "parent" : "driver"}
                  </Button>
                </>
              ) : page === "Start Trip" ? (
                <>
                  <MobileHeading
                    title="Start trip"
                    sub="Review your route before you start."
                  />
                  <div className="mobile-map short">
                    <RouteMap />
                  </div>
                  <InfoList
                    values={{
                      Vehicle: "VAN-012 · WP CAB-2345",
                      Route: "Green Valley Express",
                      Date: "Monday, 12 May 2025",
                      Departure: "7:00 AM",
                      Students: String(visibleStudents.length),
                      "GPS sharing": permission
                        ? "Demo permission granted"
                        : "Permission required",
                    }}
                  />
                  <div className="info-note">
                    <Icon name="shield" size={18} />
                    GPS sharing is simulated and only active during a trip.
                  </div>
                  <Button
                    icon="navigation"
                    onClick={() =>
                      permission
                        ? startTrip()
                        : setModal({
                            title: "Location sharing permission",
                            content: (
                              <div className="confirm-body">
                                <span className="confirm-icon">
                                  <Icon name="pin" size={30} />
                                </span>
                                <h3>Keep your route connected</h3>
                                <p>
                                  Allow simulated location sharing during active
                                  trips? This prototype never requests or stores
                                  your device location.
                                </p>
                                <div className="form-actions">
                                  <Button
                                    kind="secondary"
                                    onClick={() => setModal(null)}
                                  >
                                    Not now
                                  </Button>
                                  <Button
                                    onClick={() => {
                                      setModal(null)
                                      setPermission(true)
                                      startTrip()
                                    }}
                                  >
                                    Allow & start
                                  </Button>
                                </div>
                              </div>
                            ),
                          })
                    }
                  >
                    Start trip
                  </Button>
                </>
              ) : page === "Active Trip" ? (
                <>
                  <div className="split">
                    <MobileHeading
                      title="Active trip"
                      sub="Green Valley Express"
                    />
                    <Badge>Active · Mock</Badge>
                  </div>
                  <div className="driver-safety">
                    <Icon name="shield" size={16} />
                    Only interact when safely stopped.
                  </div>
                  <div className="mobile-map short">
                    <RouteMap onVan={() => go("My Route")} />
                  </div>
                  <ActiveTimer />
                  <div className="mobile-card">
                    <span className="eyebrow">NEXT STOP</span>
                    <h3>
                      {visibleStudents.find((s) => s.status === "Waiting")
                        ?.pickup || "Green Valley School"}
                    </h3>
                    <p className="muted">
                      {visibleStudents.find((s) => s.status === "Waiting")
                        ?.name || "All pickups complete · Continue to school"}
                    </p>
                  </div>
                  {visibleStudents.map((s) => (
                    <div className="mobile-card" key={s.id}>
                      <div className="split">
                        <strong>{s.name}</strong>
                        <Badge>{s.status}</Badge>
                      </div>
                      <AttendanceActions
                        student={s}
                        onUpdate={updateAttendance}
                      />
                    </div>
                  ))}
                  <Button kind="secondary" onClick={endTrip}>
                    End trip
                  </Button>
                  <Button
                    kind="danger-light"
                    icon="alert"
                    onClick={() => go("Emergency")}
                  >
                    Report emergency
                  </Button>
                </>
              ) : page === "Trip Summary" ? (
                <>
                  <div className="completion">
                    <span>
                      <Icon name="check" size={38} />
                    </span>
                    <h2>Another safe journey.</h2>
                    <p>Trip successfully completed.</p>
                  </div>
                  <InfoList
                    values={{
                      Route: "Green Valley Express",
                      Students: String(
                        visibleStudents.filter(
                          (s) => s.status === "Dropped off",
                        ).length,
                      ),
                      Absent: String(
                        visibleStudents.filter((s) => s.status === "Absent")
                          .length,
                      ),
                      "Start time": "7:00 AM",
                      "End time": new Date().toLocaleTimeString([], {
                        hour: "2-digit",
                        minute: "2-digit",
                      }),
                      "GPS sharing": "Stopped",
                      "Parent notifications": "Simulated · Trip ended",
                    }}
                  />
                  <Button onClick={() => go("Dashboard")}>
                    Back to dashboard
                  </Button>
                  <Button kind="secondary" onClick={() => go("Trip History")}>
                    View trip history
                  </Button>
                </>
              ) : page === "Contacts" ? (
                <>
                  <MobileHeading
                    title="Stay connected"
                    sub="Contacts for your assigned students only."
                  />
                  {visibleStudents.map((s) => (
                    <div className="mobile-card" key={s.id}>
                      <div className="person-row">
                        <Avatar name={s.parent} />
                        <div>
                          <strong>{s.parent}</strong>
                          <small>Parent of {s.name}</small>
                        </div>
                      </div>
                      <div className="two-buttons">
                        <Button
                          kind="secondary"
                          icon="phone"
                          onClick={() => call(s.parent)}
                        >
                          Call
                        </Button>
                        <Button
                          icon="message"
                          onClick={() => {
                            setSelectedStudent(s.id)
                            go("Messages")
                          }}
                        >
                          Message
                        </Button>
                      </div>
                    </div>
                  ))}
                </>
              ) : (
                <Empty
                  title="Nothing here yet"
                  text="Choose a destination from the navigation below."
                />
              )}
            </main>
            <nav className="mobile-nav" aria-label={`${role} main navigation`}>
              {navMobile.map(([next, title, icon]) => (
                <button
                  key={next}
                  className={page === next ? "active" : ""}
                  onClick={() => go(next)}
                >
                  <Icon name={icon} size={21} />
                  <span>{title}</span>
                </button>
              ))}
            </nav>
            <div className="home-indicator" />
          </section>
          <div className="mobile-side-note">
            <span className="line" />
            <Icon name="shield" size={22} />
            <strong>
              Designed around
              <br />
              their safety.
            </strong>
            <p>
              {role === "Parent"
                ? "Only your linked children are visible in this demo account."
                : "Only students assigned to VAN-012 are visible in this demo account."}
            </p>
          </div>
        </div>
      )}
      {modal && (
        <div
          className="modal-backdrop"
          onMouseDown={(e) => {
            if (e.target === e.currentTarget) setModal(null)
          }}
        >
          <section
            className="modal"
            role="dialog"
            aria-modal="true"
            aria-label={modal.title}
          >
            <header>
              <h2>{modal.title}</h2>
              <button
                className="icon-btn"
                aria-label="Close dialog"
                onClick={() => setModal(null)}
              >
                <Icon name="close" />
              </button>
            </header>
            <div className="modal-content">{modal.content}</div>
          </section>
        </div>
      )}
      {toast && (
        <div className="toast" role="status">
          <span>
            <Icon name="check" size={17} />
          </span>
          {toast}
          <button
            aria-label="Dismiss notification"
            onClick={() => setToast("")}
          >
            <Icon name="close" size={15} />
          </button>
        </div>
      )}
    </div>
  )
}

function Logo({ compact = false }: { compact?: boolean }) {
  return (
    <div className={`logo ${compact ? "compact" : ""}`}>
      <span>
        <Icon name="bus" size={25} />
      </span>
      <div>
        waylo<span className="logo-period">.</span>
        {!compact && <small>SCHOOL TRANSPORT, CONNECTED</small>}
      </div>
    </div>
  )
}
function PageHeading({
  title,
  text,
  action,
  onAction,
}: {
  title: string
  text: string
  action?: string
  onAction?: () => void
}) {
  return (
    <div className="page-heading">
      <div>
        <h1>{title}</h1>
        <p>{text}</p>
      </div>
      <div className="page-heading-actions">
        {action && (
          <Button icon="plus" onClick={onAction}>
            {action}
          </Button>
        )}
      </div>
    </div>
  )
}
function sectionDescription(section: string) {
  const descriptions: Record<string, string> = {
    Parents: "A connected community starts with the families you support.",
    Drivers: "The trusted people behind every safe school journey.",
    Students: "Every student, every stop, every detail in one place.",
    Vehicles: "Keep your fleet safe, assigned and ready for the road.",
    "Routes and Stops":
      "Thoughtfully planned routes. Smoother school mornings.",
    "Live Trips": "Stay connected to every vehicle, from departure to arrival.",
    Payments: "A clear view of transport fees and payment activity.",
    "Emergency Alerts": "Respond quickly. Keep your school community safe.",
    Feedback: "Listen to your community. Make every journey better.",
  }
  return (
    descriptions[section] || "Manage your school transport with confidence."
  )
}

function AdminDashboard({
  data,
  go,
  onDetails,
  onAssign,
  onAlert,
}: {
  data: typeof initialData
  go: (p: string) => void
  onDetails: (s: string, r: RecordRow) => void
  onAssign: () => void
  onAlert: () => void
}) {
  const activeTrips = data["Live Trips"].filter(
    (trip) => trip.status !== "Completed",
  )
  const alerts = data["Emergency Alerts"].filter(
    (alert) => alert.status !== "Resolved",
  )
  return (
    <div className="simple-dashboard">
      <PageHeading
        title="Dashboard"
        text="Your school transport, at a glance."
        action="New assignment"
        onAction={onAssign}
      />
      <div className="simple-stats">
        {[
          {
            title: "Active trips",
            value: activeTrips.length,
            icon: "bus",
            action: () => go("Live Trips"),
          },
          {
            title: "Students",
            value: data.Students.length,
            icon: "users",
            action: () => go("Students"),
          },
          {
            title: "Vehicles",
            value: data.Vehicles.length,
            icon: "route",
            action: () => go("Vehicles"),
          },
          {
            title: "Open alerts",
            value: alerts.length,
            icon: "alert",
            action: onAlert,
          },
        ].map((item) => (
          <button
            className="panel simple-stat"
            key={item.title}
            onClick={item.action}
          >
            <div>
              <span>{item.title}</span>
              <strong>{item.value}</strong>
            </div>
            <Icon name={item.icon} size={22} />
          </button>
        ))}
      </div>
      <section className="panel simple-live-map">
        <CardHead
          title="Live tracking"
          sub="Green Valley School · Simulated locations"
          action="View all trips"
          onAction={() => go("Live Trips")}
        />
        <RouteMap
          multiple
          onVan={() =>
            onDetails("Live Trips", activeTrips[0] || data["Live Trips"][0])
          }
        />
      </section>
      <section className="panel simple-trip-list">
        <CardHead
          title="Today's trips"
          action="View all"
          onAction={() => go("Live Trips")}
        />
        <div className="table-scroll">
          <table>
            <thead>
              <tr>
                <th>Route</th>
                <th>Driver</th>
                <th>Vehicle</th>
                <th>Status</th>
                <th />
              </tr>
            </thead>
            <tbody>
              {data["Live Trips"].slice(0, 3).map((trip) => (
                <tr key={trip.id}>
                  <td>
                    <strong>{trip.name}</strong>
                  </td>
                  <td>{trip.driver}</td>
                  <td>{trip.vehicle}</td>
                  <td>
                    <Badge>{trip.status}</Badge>
                  </td>
                  <td>
                    <button
                      className="text-button"
                      onClick={() => onDetails("Live Trips", trip)}
                    >
                      Details
                      <Icon name="chevron" size={14} />
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  )
}

function DataTable({
  title,
  rows,
  onView,
  onEdit,
  onAction,
  actionLabel = "Edit",
}: {
  title: string
  rows: RecordRow[]
  onView: (r: RecordRow) => void
  onEdit: (r: RecordRow) => void
  onAction?: (r: RecordRow) => void
  actionLabel?: string
}) {
  const [query, setQuery] = useState("")
  const [status, setStatus] = useState("All statuses")
  const [currentPage, setCurrentPage] = useState(1)
  const columns = Object.keys(rows[0] || {})
    .filter((k) => !["comments", "description", "recordedAt"].includes(k))
    .slice(0, 7)
  const statuses = [...new Set(rows.map((r) => r.status).filter(Boolean))]
  const filtered = rows.filter(
    (row) =>
      Object.values(row)
        .join(" ")
        .toLowerCase()
        .includes(query.toLowerCase()) &&
      (status === "All statuses" || row.status === status),
  )
  const shown = filtered.slice((currentPage - 1) * 5, currentPage * 5)
  return (
    <section className="panel records-panel">
      <div className="table-toolbar">
        <h3>
          {title}
          <span>{rows.length}</span>
        </h3>
        <div>
          <label className="table-search">
            <Icon name="search" size={16} />
            <input
              placeholder="Search records..."
              value={query}
              onChange={(e) => {
                setQuery(e.target.value)
                setCurrentPage(1)
              }}
            />
          </label>
          <select
            aria-label="Filter by status"
            value={status}
            onChange={(e) => {
              setStatus(e.target.value)
              setCurrentPage(1)
            }}
          >
            <option>All statuses</option>
            {statuses.map((s) => (
              <option key={s}>{s}</option>
            ))}
          </select>
        </div>
      </div>
      {!shown.length ? (
        <Empty
          title="No matching records"
          text="Try another search or change the status filter."
        />
      ) : (
        <div className="table-scroll">
          <table>
            <thead>
              <tr>
                {columns.map((c) => (
                  <th key={c}>{label(c)}</th>
                ))}
                <th>ACTIONS</th>
              </tr>
            </thead>
            <tbody>
              {shown.map((r) => (
                <tr key={r.id}>
                  {columns.map((c) => (
                    <td key={c}>
                      {c === "status" ? (
                        <Badge>{r[c]}</Badge>
                      ) : c === "name" ? (
                        <button
                          className="table-name"
                          onClick={() => onView(r)}
                        >
                          {r[c]}
                        </button>
                      ) : (
                        r[c]
                      )}
                    </td>
                  ))}
                  <td>
                    <div className="table-row-actions">
                      <button onClick={() => onView(r)}>View</button>
                      <button
                        onClick={() => (onAction ? onAction(r) : onEdit(r))}
                      >
                        {actionLabel}
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
      <div className="table-foot">
        <span>
          Showing {filtered.length ? (currentPage - 1) * 5 + 1 : 0}–
          {Math.min(currentPage * 5, filtered.length)} of {filtered.length}{" "}
          records
        </span>
        <div className="pagination">
          <button
            disabled={currentPage === 1}
            onClick={() => setCurrentPage(currentPage - 1)}
          >
            Previous
          </button>
          <span>{currentPage}</span>
          <button
            disabled={currentPage * 5 >= filtered.length}
            onClick={() => setCurrentPage(currentPage + 1)}
          >
            Next
          </button>
        </div>
      </div>
    </section>
  )
}

function RecordForm({
  fields,
  row,
  onSave,
}: {
  fields: string[]
  row?: RecordRow
  onSave: (v: Record<string, string>) => void
}) {
  const [error, setError] = useState("")
  return (
    <form
      className="stacked-form"
      onSubmit={(e) => {
        e.preventDefault()
        const values = Object.fromEntries(
          new FormData(e.currentTarget).entries(),
        ) as Record<string, string>
        if (Object.values(values).some((v) => !v.trim())) {
          setError("Please complete all required fields.")
          return
        }
        onSave(values)
      }}
    >
      {fields.map((f) => (
        <Field key={f} name={label(f)}>
          {f === "status" ? (
            <select name={f} defaultValue={row?.[f] || "Active"}>
              {[
                ...new Set([
                  row?.[f] || "Active",
                  "Active",
                  "Inactive",
                  "Available",
                  "Maintenance",
                  "Pending",
                  "Completed",
                  "Resolved",
                ]),
              ].map((s) => (
                <option key={s}>{s}</option>
              ))}
            </select>
          ) : (
            <input
              name={f}
              defaultValue={row?.[f]}
              required
              type={f === "email" ? "email" : f === "phone" ? "tel" : "text"}
              placeholder={`Enter ${label(f).toLowerCase()}`}
            />
          )}
        </Field>
      ))}
      {error && <p className="form-error">{error}</p>}
      <p className="info-note">
        Saved to this prototype session only. No real account is created.
      </p>
      <Button type="submit" icon="check">
        Save {row ? "changes" : "record"}
      </Button>
    </form>
  )
}
function AssignmentForm({
  data,
  driver,
  onSave,
}: {
  data: typeof initialData
  driver?: RecordRow
  onSave: (v: Record<string, string>) => void
}) {
  return (
    <form
      className="stacked-form"
      onSubmit={(e) => {
        e.preventDefault()
        onSave(
          Object.fromEntries(
            new FormData(e.currentTarget).entries(),
          ) as Record<string, string>,
        )
      }}
    >
      <p className="muted">
        Connect a driver, vehicle and student to a planned route.
      </p>
      {[
        ["driver", "Driver", data.Drivers.map((d) => d.name), driver?.name],
        ["vehicle", "Vehicle", data.Vehicles.map((d) => d.id), driver?.vehicle],
        [
          "route",
          "Route",
          data["Routes and Stops"].map((d) => d.name),
          driver?.route,
        ],
        ["student", "Student", data.Students.map((d) => d.name), undefined],
        ["pickup", "Pickup stop", stops.slice(1, -1), undefined],
        [
          "dropoff",
          "Drop-off stop",
          ["Green Valley School", "Lakeside Academy", "Oakridge Elementary"],
          undefined,
        ],
      ].map(([key, title, options, value]) => (
        <Field key={String(key)} name={String(title)}>
          <select name={String(key)} defaultValue={value as string | undefined}>
            {(options as string[]).map((o) => (
              <option key={o}>{o}</option>
            ))}
          </select>
        </Field>
      ))}
      <Button type="submit" icon="shield">
        Save assignment
      </Button>
    </form>
  )
}
function NotificationForm({
  onSend,
}: {
  onSend: (v: Record<string, string>) => void
}) {
  const [template, setTemplate] = useState("Custom message")
  return (
    <form
      className="stacked-form"
      onSubmit={(e) => {
        e.preventDefault()
        onSend(
          Object.fromEntries(
            new FormData(e.currentTarget).entries(),
          ) as Record<string, string>,
        )
      }}
    >
      <Field name="Notification template">
        <select value={template} onChange={(e) => setTemplate(e.target.value)}>
          {[
            "Custom message",
            "Trip delay",
            "School announcement",
            "Fee reminder",
          ].map((s) => (
            <option key={s}>{s}</option>
          ))}
        </select>
      </Field>
      <Field name="Audience">
        <select name="audience">
          <option>All parents</option>
          <option>All drivers</option>
          <option>Green Valley Express parents</option>
        </select>
      </Field>
      <Field name="Title">
        <input
          name="title"
          key={template}
          defaultValue={template === "Custom message" ? "" : template}
          required
          placeholder="A short, helpful title"
        />
      </Field>
      <Field name="Message">
        <textarea
          required
          name="message"
          placeholder="What would you like your community to know?"
          rows={4}
        />
      </Field>
      <p className="info-note">This creates a simulated notification only.</p>
      <Button type="submit" icon="bell">
        Send demo notification
      </Button>
    </form>
  )
}
function NotificationPanel({
  read,
  onRead,
  mobile = false,
  extra = [],
}: {
  read: boolean
  onRead: () => void
  mobile?: boolean
  extra?: {
    title: string
    text: string
    time: string
    icon: string
    color: string
  }[]
}) {
  const [selected, setSelected] = useState<number | null>(null)
  const [filter, setFilter] = useState("All updates")
  const all = mobile
    ? [
        {
          title: "Your van is approaching",
          text: "Michael is 8 minutes away from 42 Maple Avenue.",
          time: "Just now",
          icon: "bus",
          color: "blue",
        },
        {
          title: "Morning trip started",
          text: "VAN-012 has started the Green Valley Express route.",
          time: "7:00 AM",
          icon: "navigation",
          color: "teal",
        },
        {
          title: "Daniel arrived safely",
          text: "Drop-off confirmed at Green Valley School.",
          time: "Yesterday, 7:52 AM",
          icon: "check",
          color: "teal",
        },
        {
          title: "A little delay on your route",
          text: "Traffic on Maple Avenue added 5 minutes to yesterday's journey.",
          time: "Yesterday, 7:20 AM",
          icon: "clock",
          color: "amber",
        },
        {
          title: "Trip complete",
          text: "Yesterday's afternoon journey ended safely.",
          time: "Yesterday, 3:45 PM",
          icon: "shield",
          color: "blue",
        },
        ...notices,
      ]
    : [...extra, ...notices]
  return (
    <section
      className={
        mobile ? "mobile-card notification-panel" : "panel notification-panel"
      }
    >
      <div className="notification-tools">
        <select
          value={filter}
          onChange={(e) => setFilter(e.target.value)}
          aria-label="Notification filter"
        >
          <option>All updates</option>
          <option>Unread</option>
        </select>
        <button className="text-button" onClick={onRead}>
          Mark all as read <Icon name="check" size={15} />
        </button>
      </div>
      {read && filter === "Unread" ? (
        <Empty
          title="You're all caught up"
          text="No unread notifications."
          icon="bell"
        />
      ) : (
        all.map((n, i) => (
          <div
            key={n.title}
            className={`notice ${!read && i < 2 ? "unread" : ""}`}
          >
            <button onClick={() => setSelected(selected === i ? null : i)}>
              <span className={`update-icon ${n.color}`}>
                <Icon name={n.icon} size={18} />
              </span>
              <span>
                <strong>{n.title}</strong>
                <p>{n.text}</p>
                <small>{n.time}</small>
              </span>
              {!read && i < 2 && <i className="unread-dot" />}
            </button>
            {selected === i && (
              <div className="notice-detail">
                For authorised school transport users only. This sample update
                is linked to Green Valley Express.{" "}
                <Badge tone={read ? "green" : "blue"}>
                  {read ? "Read" : "Unread"}
                </Badge>
              </div>
            )}
          </div>
        ))
      )}
    </section>
  )
}

function AttendanceChart() {
  return (
    <div className="attendance-chart">
      <div className="chart-y">
        <span>100%</span>
        <span>75%</span>
        <span>50%</span>
        <span>25%</span>
      </div>
      <div className="chart-bars">
        {[94, 88, 96, 91, 97, 76, 84].map((n, i) => (
          <div key={i}>
            <div className="bar-track">
              <i style={{ height: `${n}%` }} />
              <span style={{ height: `${100 - n}%` }} />
            </div>
            <small>
              {["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"][i]}
            </small>
          </div>
        ))}
      </div>
      <div className="chart-legend">
        <span>
          <i className="key-dot blue" />
          Present
        </span>
        <span>
          <i className="key-dot pale" />
          Absent
        </span>
      </div>
    </div>
  )
}
function Reports({ onExport }: { onExport: (f: string) => void }) {
  const [period, setPeriod] = useState("This month")
  const [report, setReport] = useState("Daily trips")
  return (
    <>
      <PageHeading
        title="Reports & analytics"
        text="Turn everyday journeys into meaningful insights."
      />
      <div className="report-controls">
        <div className="segmented">
          {[
            "Daily trips",
            "Monthly trips",
            "Attendance",
            "Vehicle usage",
            "Route activity",
            "Payments",
            "Driver performance",
          ].map((t) => (
            <button
              className={report === t ? "active" : ""}
              key={t}
              onClick={() => setReport(t)}
            >
              {t}
            </button>
          ))}
        </div>
        <div>
          <select
            aria-label="Report date range"
            value={period}
            onChange={(e) => setPeriod(e.target.value)}
          >
            <option>This month</option>
            <option>Last month</option>
            <option>This week</option>
          </select>
          <Button
            kind="secondary"
            icon="download"
            onClick={() => onExport("csv")}
          >
            Export CSV
          </Button>
          <Button
            kind="secondary"
            icon="download"
            onClick={() => onExport("pdf")}
          >
            Print / save PDF
          </Button>
        </div>
      </div>
      <div className="three-metrics">
        {[
          [
            report === "Payments" ? "Collected" : "Total journeys",
            period === "This week" ? "216" : "948",
          ],
          ["On-time arrival", "97.8%"],
          ["Student attendance", "94.2%"],
        ].map(([title, value]) => (
          <div className="panel simple-metric" key={title}>
            <span>{title}</span>
            <strong>{value}</strong>
            <small className="positive">↑ Better than last period</small>
          </div>
        ))}
      </div>
      <section className="panel">
        <CardHead
          title={`${report} overview`}
          sub={`${period} · Demonstration analytics`}
        />
        <AttendanceChart />
      </section>
      <div className="panel report-summary">
        <CardHead title="A little more context" />
        <p>
          Green Valley Express recorded the highest on-time performance this
          period. School transport attendance remained above 90% on weekdays.
        </p>
        <table>
          <thead>
            <tr>
              <th>ROUTE</th>
              <th>COMPLETED TRIPS</th>
              <th>ON-TIME</th>
              <th>ATTENDANCE</th>
            </tr>
          </thead>
          <tbody>
            {[
              "Green Valley Express",
              "Maplewood Loop",
              "Lakeside Route",
              "Oakridge North",
            ].map((s, i) => (
              <tr key={s}>
                <td>{s}</td>
                <td>{period === "This week" ? 12 - i : 48 - i * 4}</td>
                <td>{98 - i}%</td>
                <td>{96 - i}%</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </>
  )
}
function exportReport(
  data: typeof initialData,
  format: string,
  notify: (s: string) => void,
) {
  if (format === "pdf") {
    window.print()
    notify("Use your browser's print dialog to save this sample report as PDF.")
    return
  }
  const rows = data["Live Trips"]
  const keys = Object.keys(rows[0])
  const csv = [keys, ...rows.map((r) => keys.map((k) => r[k]))]
    .map((row) =>
      row.map((v) => `"${String(v).replace(/"/g, '""')}"`).join(","),
    )
    .join("\n")
  const url = URL.createObjectURL(new Blob([csv], { type: "text/csv" }))
  const a = document.createElement("a")
  a.href = url
  a.download = "waylo-sample-trip-report.csv"
  a.click()
  URL.revokeObjectURL(url)
  notify("Sample trip report exported as CSV")
}

type MobileHeadingProps = {
  title: string
  sub?: string
}
function MobileHeading({ title, sub }: MobileHeadingProps) {
  return (
    <div className="mobile-heading">
      <h2>{title}</h2>
      {sub && <p>{sub}</p>}
    </div>
  )
}
function ParentHome({
  student,
  students,
  selectChild,
  go,
  call,
  noTrip,
}: {
  student?: RecordRow
  students: RecordRow[]
  selectChild: (s: string) => void
  go: (s: string) => void
  call: () => void
  noTrip: boolean
}) {
  return (
    <>
      <div className="mobile-greeting">
        <div>
          <span>MONDAY, 12 MAY</span>
          <h1>
            Good morning, Sarah<span>.</span>
          </h1>
          <p>Here's your child's trip today.</p>
        </div>
        <Avatar name="Sarah Williams" />
      </div>
      <div className="child-selector">
        <Avatar name={student?.name || "Your Child"} color="blue" />
        <div>
          <small>CHILD</small>
          <select
            aria-label="Select child"
            value={student?.name}
            onChange={(e) => selectChild(e.target.value)}
          >
            {students.map((s) => (
              <option key={s.id}>{s.name}</option>
            ))}
          </select>
          <span>{student?.grade} · Green Valley International</span>
        </div>
        <Icon name="down" size={16} />
      </div>
      <section className="mobile-trip-hero">
        <div className="split">
          <span className="light-status">
            <i />
            {noTrip ? "No active trip" : "Trip in progress"}
          </span>
          <span>VAN-012</span>
        </div>
        <div className="mobile-eta">
          <div>
            <p>{noTrip ? "Next pickup" : "Arriving in"}</p>
            <strong>
              {noTrip ? "7:35" : "8"}
              <small>{noTrip ? " AM" : " min"}</small>
            </strong>
            <span>
              {noTrip ? "Tomorrow morning" : "Right on time for 7:35 AM"}
            </span>
          </div>
          <div className="bus-art">
            <div className="bus-drawing">
              <i />
              <i />
              <i />
              <span />
              <b />
            </div>
            <div className="bus-road" />
          </div>
        </div>
        <div className="hero-stop">
          <Icon name="pin" size={17} />
          <div>
            <small>Your pickup stop</small>
            <strong>{student?.pickup || "42 Maple Avenue"}</strong>
          </div>
          <Icon name="shield" size={18} />
        </div>
        <Button onClick={() => go("Track Van")} icon="pin">
          Track your van
        </Button>
      </section>
      <div className="mobile-section-title">
        <h3>Today's journey</h3>
        <button onClick={() => go("Estimated Arrival")}>
          View details <Icon name="chevron" size={12} />
        </button>
      </div>
      <div className="mobile-journey">
        {[
          ["check", "Morning trip started", "7:00 AM", "done"],
          ["bus", "On the way to Daniel", "8 minutes away", "current"],
          ["school", "Green Valley School", "Expected 7:55 AM", ""],
        ].map(([icon, title, sub, state]) => (
          <div className={state} key={title}>
            <span>
              <Icon name={icon} size={16} />
            </span>
            <div>
              <strong>{title}</strong>
              <small>{sub}</small>
            </div>
            {state === "current" && <Badge>On route</Badge>}
          </div>
        ))}
      </div>
      <DriverCard onView={() => go("Driver Details")} call={call} />
      <div className="two-buttons">
        <Button kind="secondary" icon="message" onClick={() => go("Messages")}>
          Message driver
        </Button>
        <Button
          kind="secondary"
          icon="calendar"
          onClick={() => go("Trip History")}
        >
          Trip history
        </Button>
      </div>
      <details className="mobile-more">
        <summary>
          More options
          <Icon name="down" size={16} />
        </summary>
        <div className="quick-grid">
          {[
            ["Payments", "card", "Payments"],
            ["Attendance", "check", "Attendance"],
            ["Feedback", "star", "Feedback"],
            ["Emergency", "alert", "Emergency help"],
          ].map(([next, icon, title]) => (
            <button key={next} onClick={() => go(next)}>
              <Icon name={icon} size={20} />
              <span>{title}</span>
            </button>
          ))}
        </div>
      </details>
      <div className="mobile-privacy">
        <Icon name="lock" size={13} />
        Only you and authorised staff can see this journey.
      </div>
    </>
  )
}
type DriverCardProps = {
  onView: () => void
  call: () => void
}
function DriverCard({ onView, call }: DriverCardProps) {
  return (
    <div className="driver-card">
      <button onClick={onView}>
        <Avatar name="Michael Perera" color="teal" />
        <span>
          <small>YOUR DRIVER</small>
          <strong>Michael Perera</strong>
          <span>
            <Icon name="shield" size={11} />
            Verified · WP CAB-2345
          </span>
        </span>
      </button>
      <button
        className="driver-call"
        aria-label="Call Michael Perera"
        onClick={call}
      >
        <Icon name="phone" size={18} />
      </button>
    </div>
  )
}
function InfoList({ values }: { values: Record<string, string> }) {
  return (
    <div className="mobile-card info-list">
      {Object.entries(values).map(([k, v]) => (
        <div key={k}>
          <span>{k}</span>
          <strong>{v}</strong>
        </div>
      ))}
    </div>
  )
}
function StopList() {
  const [show, setShow] = useState(false)
  return (
    <div className="mobile-card">
      <button className="split stop-list-toggle" onClick={() => setShow(!show)}>
        <strong>Route stops</strong>
        <Icon name="down" size={18} />
      </button>
      {show && (
        <div className="stop-list">
          {stops.map((s, i) => (
            <div key={s}>
              <span>{i + 1}</span>
              <div>
                <strong>{s}</strong>
                <small>
                  {i < 3
                    ? "Completed"
                    : i === 3
                      ? "Next stop · 7:35 AM"
                      : "Upcoming"}
                </small>
              </div>
              <Icon name={i < 3 ? "check" : "pin"} size={15} />
            </div>
          ))}
        </div>
      )}
    </div>
  )
}

function StudentList({
  role,
  students,
  open,
  onAdd,
  onEdit,
}: {
  role: Role
  students: RecordRow[]
  open: (s: RecordRow) => void
  onAdd: () => void
  onEdit: (s: RecordRow) => void
}) {
  const [query, setQuery] = useState("")
  const [filter, setFilter] = useState("All")
  const shown = students.filter(
    (s) =>
      s.name.toLowerCase().includes(query.toLowerCase()) &&
      (filter === "All" || s.status === filter),
  )
  return (
    <>
      <MobileHeading
        title={role === "Parent" ? "My children" : "Assigned students"}
        sub={
          role === "Parent"
            ? "Big adventures start with a safe ride."
            : "Assigned to VAN-012 · Green Valley Express"
        }
      />
      <label className="mobile-search">
        <Icon name="search" size={18} />
        <input
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Search students..."
        />
      </label>
      {role === "Driver" && (
        <div className="filter-scroll">
          {["All", "Waiting", "Picked up", "Dropped off", "Absent"].map((s) => (
            <button
              className={filter === s ? "active" : ""}
              onClick={() => setFilter(s)}
              key={s}
            >
              {s}
            </button>
          ))}
        </div>
      )}
      {!shown.length && (
        <Empty
          title={
            query || filter !== "All"
              ? "No matching students"
              : "No children registered"
          }
          text="Add a child or adjust your filters."
          icon="users"
        />
      )}
      {shown.map((s) => (
        <div className="mobile-card student-card" key={s.id}>
          <div className="person-row">
            <Avatar name={s.name} color="blue" />
            <div>
              <strong>{s.name}</strong>
              <small>
                {s.grade} · {s.school}
              </small>
            </div>
          </div>
          <Badge>{s.status}</Badge>
          <div className="student-locations">
            <span>
              <Icon name="pin" size={15} />
              {s.pickup}
            </span>
            <span>
              <Icon name="school" size={15} />
              {s.dropoff}
            </span>
            <span>
              <Icon name="bus" size={15} />
              {s.vehicle}
            </span>
          </div>
          <div className="two-buttons">
            <Button kind="secondary" onClick={() => open(s)}>
              View details
            </Button>
            {role === "Parent" && (
              <Button kind="ghost" onClick={() => onEdit(s)}>
                Edit details
              </Button>
            )}
          </div>
        </div>
      ))}
      {role === "Parent" && (
        <Button icon="plus" onClick={onAdd}>
          Add a child
        </Button>
      )}
      <div className="mobile-privacy">
        <Icon name="lock" size={13} />
        {role === "Parent"
          ? "Only children linked to your account are shown."
          : "Only your assigned students are shown."}
      </div>
    </>
  )
}
function StudentForm({
  student,
  onSave,
}: {
  student?: RecordRow
  onSave: (v: Record<string, string>) => void
}) {
  const [pin, setPin] = useState(false)
  return (
    <form
      className="stacked-form mobile-form"
      onSubmit={(e) => {
        e.preventDefault()
        onSave(
          Object.fromEntries(
            new FormData(e.currentTarget).entries(),
          ) as Record<string, string>,
        )
      }}
    >
      {[
        ["name", "Student full name"],
        ["grade", "Grade"],
        ["school", "School name"],
        ["address", "Home address"],
        ["emergency", "Emergency contact"],
        ["pickup", "Pickup location"],
        ["dropoff", "Drop-off location"],
      ].map(([key, title]) => (
        <Field key={key} name={title}>
          <input
            name={key}
            defaultValue={student?.[key]}
            placeholder={title}
            type={key === "emergency" ? "tel" : "text"}
            required
          />
        </Field>
      ))}
      <Field name="Relationship to student">
        <select name="relationship">
          <option>Parent</option>
          <option>Legal guardian</option>
        </select>
      </Field>
      <Button kind="secondary" icon="pin" onClick={() => setPin(!pin)}>
        {pin ? "Hide location picker" : "Open location picker"}
      </Button>
      {pin && (
        <div className="location-picker">
          <RouteMap />
          <p className="tiny muted">
            Demo location picker — select a sample pickup.
          </p>
          <Field name="Sample pickup">
            <select
              onChange={(e) => {
                const form = e.target.closest("form")
                const input = form?.elements.namedItem(
                  "pickup",
                ) as HTMLInputElement
                if (input) input.value = e.target.value
              }}
            >
              <option>Select a location</option>
              {stops.slice(1, -1).map((s) => (
                <option key={s}>{s}</option>
              ))}
            </select>
          </Field>
        </div>
      )}
      <p className="info-note">
        <Icon name="lock" size={16} />
        Student details are shown only to linked guardians and assigned staff in
        this prototype.
      </p>
      <Button type="submit" icon="check">
        Save child details
      </Button>
    </form>
  )
}

function Chat({
  role,
  parent = "Sarah Williams",
  student = "Daniel Williams",
  notify,
  call,
  empty,
}: {
  role: Role
  parent?: string
  student?: string
  notify: (s: string) => void
  call: () => void
  empty: boolean
}) {
  const [messages, setMessages] = useState(
    empty
      ? []
      : [
          {
            text:
              role === "Parent"
                ? "Good morning, Sarah! We're on our way. Daniel's pickup is at 7:35."
                : `Hello, Michael. ${student.split(" ")[0]} will be waiting at the usual stop. Thank you!`,
            mine: false,
            time: "7:12 AM",
          },
          {
            text:
              role === "Parent"
                ? "Good morning! We'll be ready. Thank you, Michael."
                : "Perfect, we're on our way. See you shortly!",
            mine: true,
            time: "7:14 AM",
          },
        ],
  )
  const [input, setInput] = useState("")
  const name = role === "Parent" ? "Michael Perera" : parent
  return (
    <div className="chat-view">
      <MobileHeading title="Messages" sub="Connected when you need to be." />
      <div className="chat-person">
        <Avatar name={name} color="teal" />
        <div>
          <strong>{name}</strong>
          <small>
            {role === "Parent"
              ? "Your driver · Replies when stopped"
              : `Parent of ${student}`}
          </small>
        </div>
        <button className="icon-btn" aria-label={`Call ${name}`} onClick={call}>
          <Icon name="phone" size={19} />
        </button>
      </div>
      <div className="chat-date">TODAY, MAY 12</div>
      <div className="chat-messages">
        {!messages.length && (
          <Empty
            title="Start a conversation"
            text="A friendly hello can go a long way."
            icon="message"
          />
        )}
        {messages.map((m, i) => (
          <div className={`chat-bubble ${m.mine ? "mine" : ""}`} key={i}>
            <p>{m.text}</p>
            <span>
              {m.time}
              {m.mine && (
                <>
                  <Icon name="check" size={11} />
                  <span className="tiny">Sent</span>
                </>
              )}
            </span>
          </div>
        ))}
      </div>
      <div className="chat-safety">
        <Icon name="shield" size={14} />
        Drivers respond only when safely stopped.
      </div>
      <form
        className="chat-input"
        onSubmit={(e) => {
          e.preventDefault()
          if (!input.trim()) return
          setMessages([
            ...messages,
            {
              text: input.trim(),
              mine: true,
              time: new Date().toLocaleTimeString([], {
                hour: "2-digit",
                minute: "2-digit",
              }),
            },
          ])
          setInput("")
          notify("Demo message sent — not delivered to a real recipient")
        }}
      >
        <input
          aria-label="Message"
          placeholder="Write a message..."
          value={input}
          onChange={(e) => setInput(e.target.value)}
        />
        <button aria-label="Send message" disabled={!input.trim()}>
          <Icon name="arrow" size={20} />
        </button>
      </form>
    </div>
  )
}
function TripHistory({
  role,
  students,
  onView,
  completed,
}: {
  role: Role
  students: RecordRow[]
  onView: (r: RecordRow) => void
  completed: boolean
}) {
  const [period, setPeriod] = useState("This week")
  const [student, setStudent] = useState("All students")
  return (
    <>
      <MobileHeading
        title="Trip history"
        sub="A record of safe arrivals and school-day adventures."
      />
      <div className="mobile-card history-summary">
        <div>
          <strong>
            {period === "This week" ? (completed ? "11" : "10") : "42"}
          </strong>
          <span>Completed rides</span>
        </div>
        <div>
          <strong>
            100<small>%</small>
          </strong>
          <span>Safe arrivals</span>
        </div>
      </div>
      <div className="two-selects">
        <select
          aria-label="Date filter"
          value={period}
          onChange={(e) => setPeriod(e.target.value)}
        >
          <option>This week</option>
          <option>This month</option>
        </select>
        <select
          aria-label="Student filter"
          value={student}
          onChange={(e) => setStudent(e.target.value)}
        >
          <option>All students</option>
          {students.map((s) => (
            <option key={s.id}>{s.name}</option>
          ))}
        </select>
      </div>
      {Array.from({ length: period === "This week" ? 5 : 12 }, (_, i) => {
        const trip = {
          id: `TRP-${1048 - i}`,
          name: "Green Valley Express",
          date: `May ${12 - i}, 2025`,
          student:
            student === "All students"
              ? students[0]?.name || "Daniel Williams"
              : student,
          driver: "Michael Perera",
          vehicle: "VAN-012",
          pickup: "7:35 AM",
          dropoff: "7:55 AM",
          status: "Completed",
        }
        return (
          <button
            className="mobile-card history-card"
            key={trip.id}
            onClick={() => onView(trip)}
          >
            <div className="split">
              <strong>{trip.date}</strong>
              <Badge>Completed</Badge>
            </div>
            <p>{role === "Parent" ? trip.student : trip.name}</p>
            <div>
              <span>
                <Icon name="bus" size={15} />
                VAN-012 · Michael Perera
              </span>
              <span>
                <Icon name="clock" size={15} />
                7:35 AM → 7:55 AM
              </span>
            </div>
            <span className="history-detail">
              View trip details <Icon name="arrow" size={14} />
            </span>
          </button>
        )
      })}
    </>
  )
}
function Attendance({ student }: { student: string }) {
  const [day, setDay] = useState(12)
  return (
    <>
      <MobileHeading title="Attendance" sub={student} />
      <div className="mobile-card">
        <div className="split">
          <h3>May 2025</h3>
          <Badge>94% present</Badge>
        </div>
        <div className="calendar-grid">
          {["M", "T", "W", "T", "F", "S", "S"].map((s, i) => (
            <span className="weekday" key={i}>
              {s}
            </span>
          ))}
          {Array.from({ length: 3 }, (_, i) => (
            <span key={`blank-${i}`} />
          ))}
          {Array.from({ length: 31 }, (_, i) => (
            <button
              key={i}
              className={`${i + 1 === day ? "selected" : ""} ${
                i < 12 ? (i === 6 ? "absent" : "present") : ""
              }`}
              onClick={() => setDay(i + 1)}
            >
              {i + 1}
            </button>
          ))}
        </div>
        <div className="calendar-legend">
          <span>
            <i className="key-dot teal" />
            Present
          </span>
          <span>
            <i className="key-dot red" />
            Absent
          </span>
          <span>Future dates unmarked</span>
        </div>
      </div>
      <InfoList
        values={{
          "Selected day": `May ${day}, 2025`,
          Status:
            day > 12 ? "Not yet recorded" : day === 7 ? "Absent" : "Present",
          "Pickup confirmation":
            day > 12 || day === 7 ? "—" : "7:35 AM · Confirmed",
          "Drop-off confirmation":
            day > 12 || day === 7 ? "—" : "7:55 AM · Confirmed",
        }}
      />
      <div className="mobile-card attendance-summary">
        <div>
          <strong>16</strong>
          <span>Present</span>
        </div>
        <div>
          <strong>1</strong>
          <span>Absent</span>
        </div>
        <div>
          <strong>94%</strong>
          <span>Attendance</span>
        </div>
      </div>
    </>
  )
}

function ParentPayments({
  payments,
  onReceipt,
  onPay,
}: {
  payments: RecordRow[]
  onReceipt: (r: RecordRow) => void
  onPay: () => void
}) {
  return (
    <>
      <MobileHeading
        title="Payments"
        sub="School transport payments for Daniel."
      />
      <div className="payment-hero">
        <span>MAY TRANSPORT FEE</span>
        <strong>
          $120<small>.00</small>
        </strong>
        <Badge tone="amber">Payment pending</Badge>
        <p>Due May 15, 2025 · Daniel Williams</p>
        <Button onClick={onPay} icon="card">
          View payment options
        </Button>
      </div>
      <p className="info-note">
        Payment demo only. No gateway is connected and no money can be charged.
      </p>
      <div className="mobile-section-title">
        <h3>Payment history</h3>
      </div>
      {payments.map((p) => (
        <button
          className="mobile-card payment-record"
          key={p.id}
          onClick={() => onReceipt(p)}
        >
          <span className="metric-icon blue">
            <Icon name="card" size={20} />
          </span>
          <div>
            <strong>{p.period}</strong>
            <small>{p.date}</small>
          </div>
          <span>
            <strong>{p.amount}</strong>
            <Badge>{p.status}</Badge>
          </span>
        </button>
      ))}
    </>
  )
}
function PaymentDemo({
  onDone,
  notify,
}: {
  onDone: () => void
  notify: (s: string) => void
}) {
  const [method, setMethod] = useState("Credit / debit card")
  const [stage, setStage] = useState(0)
  return (
    <>
      <MobileHeading
        title={
          stage === 2
            ? "Sample receipt"
            : stage === 1
              ? "Review your payment"
              : "Payment details"
        }
        sub="Demonstration only · No charge will be made"
      />
      {stage === 2 ? (
        <>
          <div className="completion">
            <span>
              <Icon name="card" size={30} />
            </span>
            <h2>Receipt preview</h2>
            <p>Example of a successful payment screen.</p>
            <Badge tone="amber">Sample only · Not a transaction</Badge>
          </div>
          <InfoList
            values={{
              Amount: "$120.00",
              Student: "Daniel Williams",
              Month: "May 2025",
              Method: method,
              Reference: "DEMO-RECEIPT-001",
              "Real payment status": "Not processed",
            }}
          />
          <Button onClick={onDone}>Back to payments</Button>
        </>
      ) : (
        <>
          <InfoList
            values={{
              Student: "Daniel Williams",
              Period: "May 2025",
              "Transport fee": "$120.00",
              "Service fee": "$0.00",
              "Total due": "$120.00",
            }}
          />
          {stage === 0 ? (
            <Field name="Payment method">
              <select
                value={method}
                onChange={(e) => setMethod(e.target.value)}
              >
                <option>Credit / debit card</option>
                <option>Bank transfer</option>
                <option>School office</option>
              </select>
            </Field>
          ) : (
            <InfoList
              values={{
                "Selected method": method,
                "Gateway connection": "Not connected",
                "Transaction status": "Not processed",
              }}
            />
          )}
          <p className="info-note">
            <Icon name="lock" size={18} />
            No card details are collected. A real gateway is required to accept
            payments.
          </p>
          <Button
            icon="card"
            onClick={() =>
              stage === 0
                ? setStage(1)
                : (setStage(2),
                  notify("Sample receipt opened. No payment was processed."))
            }
          >
            {stage === 0 ? "Review payment" : "Preview sample receipt"}
          </Button>
          {stage === 1 && (
            <Button kind="secondary" onClick={() => setStage(0)}>
              Change method
            </Button>
          )}
        </>
      )}
    </>
  )
}
function FeedbackForm({
  onSave,
}: {
  onSave: (v: Record<string, string>) => void
}) {
  const [rating, setRating] = useState(0)
  return (
    <form
      className="stacked-form mobile-form"
      onSubmit={(e) => {
        e.preventDefault()
        if (!rating) return
        onSave({
          ...Object.fromEntries(
            new FormData(e.currentTarget).entries(),
          ) as Record<string, string>,
          rating: `${rating} / 5`,
        })
      }}
    >
      <Field name="Driver">
        <select name="driver">
          <option>Michael Perera</option>
        </select>
      </Field>
      <div className="rating-stars" aria-label="Choose a star rating">
        {[1, 2, 3, 4, 5].map((n) => (
          <button
            type="button"
            key={n}
            aria-label={`${n} stars`}
            className={n <= rating ? "selected" : ""}
            onClick={() => setRating(n)}
          >
            <Icon name="star" size={34} />
          </button>
        ))}
      </div>
      <Field name="Feedback category">
        <select name="category">
          <option>Overall experience</option>
          <option>Punctuality</option>
          <option>Safety</option>
          <option>Communication</option>
          <option>Vehicle condition</option>
        </select>
      </Field>
      <Field name="Comments">
        <textarea
          name="comments"
          required
          rows={5}
          placeholder="Tell us about your experience..."
        />
      </Field>
      <Button type="submit" disabled={!rating}>
        Submit feedback
      </Button>
    </form>
  )
}
function EmergencyForm({
  role,
  onSubmit,
}: {
  role: Role
  onSubmit: (v: Record<string, string>) => void
}) {
  return (
    <form
      className="stacked-form mobile-form"
      onSubmit={(e) => {
        e.preventDefault()
        onSubmit(
          Object.fromEntries(
            new FormData(e.currentTarget).entries(),
          ) as Record<string, string>,
        )
      }}
    >
      <Field name="Emergency type">
        <select name="type">
          {[
            "Vehicle breakdown",
            "Accident",
            "Medical emergency",
            "Route obstruction",
            "Student safety",
            "Other issue",
          ].map((s) => (
            <option key={s}>{s}</option>
          ))}
        </select>
      </Field>
      {role === "Parent" && (
        <Field name="Related student">
          <select name="student">
            <option>Daniel Williams</option>
          </select>
        </Field>
      )}
      <Field name="Current location">
        <input
          name="location"
          defaultValue="Maple Avenue · Simulated GPS"
          required
        />
      </Field>
      <Field name="What happened?">
        <textarea
          name="description"
          placeholder="Share details to help your transport team respond..."
          required
          rows={4}
        />
      </Field>
      <Button type="submit" kind="danger" icon="alert">
        Review emergency alert
      </Button>
    </form>
  )
}
function DriverHome({
  tripState,
  students,
  go,
  endTrip,
}: {
  tripState: string
  students: RecordRow[]
  go: (s: string) => void
  endTrip: () => void
}) {
  return (
    <>
      <div className="mobile-greeting">
        <div>
          <span>MONDAY, 12 MAY</span>
          <h1>
            Hello, Michael<span>.</span>
          </h1>
          <p>Here's your route for today.</p>
        </div>
        <Avatar name="Michael Perera" color="teal" />
      </div>
      <div className="driver-safety">
        <Icon name="shield" size={17} />
        Your attention belongs on the road.
      </div>
      <div className="mobile-trip-hero driver-hero">
        <div className="split">
          <Badge tone={tripState === "Active" ? "green" : "blue"}>
            {tripState}
          </Badge>
          <span>VAN-012</span>
        </div>
        <h2>
          Green Valley
          <br />
          Express
        </h2>
        <p>Maple Avenue → Green Valley School</p>
        <div className="driver-van">
          <Icon name="bus" size={23} />
          <span>
            Toyota HiAce<small>WP CAB-2345 · 16 seats</small>
          </span>
        </div>
        <Button
          onClick={() =>
            go(tripState === "Active" ? "Active Trip" : "Start Trip")
          }
          icon={tripState === "Active" ? "navigation" : "bus"}
        >
          {tripState === "Active"
            ? "Continue active trip"
            : "Prepare & start trip"}
        </Button>
      </div>
      <div className="driver-metrics">
        {[
          ["Assigned", students.length],
          [
            "Picked up",
            students.filter((s) =>
              ["Picked up", "Dropped off"].includes(s.status),
            ).length,
          ],
          [
            "Dropped off",
            students.filter((s) => s.status === "Dropped off").length,
          ],
          ["Waiting", students.filter((s) => s.status === "Waiting").length],
        ].map(([t, n]) => (
          <div key={t}>
            <strong>{n}</strong>
            <span>{t}</span>
          </div>
        ))}
      </div>
      <div className="two-buttons">
        <Button kind="secondary" icon="route" onClick={() => go("My Route")}>
          View route
        </Button>
        <Button kind="secondary" icon="users" onClick={() => go("Students")}>
          My students
        </Button>
      </div>
      <div className="mobile-section-title">
        <h3>Your route at a glance</h3>
        <Badge tone="blue">6 stops</Badge>
      </div>
      <div className="mobile-map short">
        <RouteMap onVan={() => go("My Route")} />
      </div>
      <StopList />
      {tripState === "Active" && (
        <Button kind="secondary" onClick={endTrip}>
          End current trip
        </Button>
      )}
      <Button kind="danger-light" icon="alert" onClick={() => go("Emergency")}>
        Emergency assistance
      </Button>
      <button className="heads-up" onClick={() => go("Contacts")}>
        <Icon name="phone" />
        <div>
          <strong>Your school community</strong>
          <p>Parent contacts, right when you need them.</p>
        </div>
        <Icon name="chevron" size={15} />
      </button>
    </>
  )
}
function ActiveTimer() {
  const [seconds, setSeconds] = useState(0)
  useEffect(() => {
    const timer = setInterval(() => setSeconds((s) => s + 1), 1000)
    return () => clearInterval(timer)
  }, [])
  return (
    <div className="active-timer">
      <Icon name="clock" size={18} />
      <span>Active demo trip</span>
      <strong>
        {Math.floor(seconds / 60)
          .toString()
          .padStart(2, "0")}
        :{(seconds % 60).toString().padStart(2, "0")}
      </strong>
    </div>
  )
}
function AttendanceActions({
  student,
  onUpdate,
}: {
  student: RecordRow
  onUpdate: (s: RecordRow, status: string) => void
}) {
  const [absent, setAbsent] = useState(false)
  return (
    <div className="attendance-actions">
      {student.status === "Waiting" ? (
        <>
          <Button onClick={() => onUpdate(student, "Picked up")} icon="check">
            Mark picked up
          </Button>
          <Button kind="ghost" onClick={() => setAbsent(!absent)}>
            Mark absent
          </Button>
          {absent && (
            <div className="absent-form">
              <Field name="Reason for absence">
                <select>
                  <option>Not at pickup stop</option>
                  <option>Parent informed school</option>
                  <option>Illness</option>
                  <option>Other</option>
                </select>
              </Field>
              <Field name="Optional note">
                <textarea rows={2} placeholder="Add a note..." />
              </Field>
              <Button
                kind="secondary"
                onClick={() => onUpdate(student, "Absent")}
              >
                Confirm absence
              </Button>
            </div>
          )}
        </>
      ) : student.status === "Picked up" ? (
        <Button onClick={() => onUpdate(student, "Dropped off")} icon="check">
          Mark dropped off
        </Button>
      ) : (
        <p className="tiny muted">
          <Icon name="check" size={13} />
          Attendance recorded · {student.status}
        </p>
      )}
    </div>
  )
}

function Settings({
  role,
  onSave,
  onLogout,
}: {
  role: Role
  onSave: () => void
  onLogout: () => void
}) {
  const [notifications, setNotifications] = useState(true)
  const [location, setLocation] = useState(true)
  const [edit, setEdit] = useState(false)
  const [password, setPassword] = useState(false)
  const [access, setAccess] = useState(false)
  const [error, setError] = useState("")
  return (
    <div
      className={`settings-layout ${role !== "Admin" ? "mobile-settings" : ""}`}
    >
      <section className="panel">
        <CardHead
          title={
            role === "Admin" ? "Administrator profile" : "Personal details"
          }
          action={edit ? "Close" : "Edit profile"}
          onAction={() => setEdit(!edit)}
        />
        {edit ? (
          <form
            className="stacked-form settings-form"
            onSubmit={(e) => {
              e.preventDefault()
              setEdit(false)
              onSave()
            }}
          >
            <Field name="Full name">
              <input
                required
                defaultValue={
                  role === "Driver"
                    ? "Michael Perera"
                    : role === "Parent"
                      ? "Sarah Williams"
                      : "Alex Morgan"
                }
              />
            </Field>
            <Field name="Email address">
              <input
                required
                type="email"
                defaultValue={
                  role === "Parent"
                    ? "sarah.w@email.com"
                    : role === "Driver"
                      ? "michael@waylo.demo"
                      : "alex@greenvalley.demo"
                }
              />
            </Field>
            <Field name="Phone">
              <input required type="tel" defaultValue="+1 (555) 204-1023" />
            </Field>
            <Field name="Address">
              <input defaultValue="42 Maple Avenue, Green Valley" />
            </Field>
            <Button type="submit">Save profile</Button>
          </form>
        ) : (
          <InfoList
            values={{
              Name:
                role === "Parent"
                  ? "Sarah Williams"
                  : role === "Driver"
                    ? "Michael Perera"
                    : "Alex Morgan",
              Email:
                role === "Parent"
                  ? "sarah.w@email.com"
                  : role === "Driver"
                    ? "michael@waylo.demo"
                    : "alex@greenvalley.demo",
              Phone: "+1 (555) 204-1023",
              ...(role === "Driver"
                ? { Vehicle: "VAN-012", Route: "Green Valley Express" }
                : { Address: "42 Maple Avenue, Green Valley" }),
            }}
          />
        )}
      </section>
      <section className="panel">
        <CardHead title="Preferences & security" />
        <div className="settings-options">
          <div>
            <span>
              <strong>Trip notifications</strong>
              <small>Stay informed about your journeys</small>
            </span>
            <button
              className={`toggle ${notifications ? "on" : ""}`}
              role="switch"
              aria-checked={notifications}
              aria-label="Trip notifications"
              onClick={() => {
                setNotifications(!notifications)
                onSave()
              }}
            >
              <i />
            </button>
          </div>
          <div>
            <span>
              <strong>Location privacy</strong>
              <small>Limit GPS to authorised active trips</small>
            </span>
            <button
              className={`toggle ${location ? "on" : ""}`}
              role="switch"
              aria-checked={location}
              aria-label="Location privacy"
              onClick={() => {
                setLocation(!location)
                onSave()
              }}
            >
              <i />
            </button>
          </div>
          <button className="list-link" onClick={() => setPassword(!password)}>
            <span>
              <strong>Change password</strong>
              <small>Keep your account secure</small>
            </span>
            <Icon name="chevron" size={16} />
          </button>
          {password && (
            <form
              className="stacked-form"
              onSubmit={(e) => {
                e.preventDefault()
                const values = new FormData(e.currentTarget)
                if (values.get("new") !== values.get("confirm")) {
                  setError("The passwords do not match.")
                  return
                }
                setPassword(false)
                setError("")
                onSave()
              }}
            >
              <Field name="Current password">
                <input type="password" required minLength={8} />
              </Field>
              <Field name="New password">
                <input name="new" type="password" required minLength={8} />
              </Field>
              <Field name="Confirm password">
                <input name="confirm" type="password" required minLength={8} />
              </Field>
              {error && <p className="form-error">{error}</p>}
              <Button type="submit">Update demo password</Button>
            </form>
          )}
          {role === "Admin" && (
            <>
              <button className="list-link" onClick={() => setAccess(!access)}>
                <span>
                  <strong>User access management</strong>
                  <small>Role-based permissions</small>
                </span>
                <Icon name="chevron" size={16} />
              </button>
              {access && (
                <InfoList
                  values={{
                    Parents: "Linked children only",
                    Drivers: "Assigned students only",
                    Administrators: "Manage transport and assignments",
                    Authentication: "Mock sessions — not production security",
                  }}
                />
              )}
              <Field name="School time zone">
                <select onChange={onSave}>
                  <option>America / New York</option>
                  <option>Asia / Colombo</option>
                  <option>Europe / London</option>
                </select>
              </Field>
            </>
          )}
          <button className="logout-link" onClick={onLogout}>
            <Icon name="logout" size={18} />
            Sign out
          </button>
        </div>
      </section>
      <p className="info-note">
        <Icon name="shield" size={17} />
        Demo permissions represent the intended access model. Real
        authentication and server-side authorisation are not connected.
      </p>
    </div>
  )
}

function Auth({
  role,
  stage,
  setStage,
  setRole,
  onPasswordReset,
}: {
  role: Role
  stage: string
  setStage: (s: string) => void
  setRole: (r: Role) => void
  onPasswordReset: () => void
}) {
  const [show, setShow] = useState(false)
  const [error, setError] = useState("")
  const [loading, setLoading] = useState(false)
  useEffect(() => {
    setError("")
  }, [stage])
  useEffect(() => {
    if (stage === "Splash") {
      const timer = setTimeout(() => setStage("Welcome"), 1700)
      return () => clearTimeout(timer)
    }
  }, [stage, setStage])
  const friendlyError = (message: string) =>
    /invalid login credentials/i.test(message)
      ? "That email or password is incorrect."
      : /email not confirmed/i.test(message)
        ? "Please confirm your email first. Check your inbox for the link."
        : /rate limit/i.test(message)
          ? "Too many attempts. Please wait a minute and try again."
          : message
  const submit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault()
    setError("")
    const values = new FormData(e.currentTarget)
    const email = String(values.get("email") ?? "").trim()
    const password = String(values.get("password") ?? "")
    if (
      ["Registration", "Reset Password"].includes(stage) &&
      password !== values.get("confirm")
    ) {
      setError("Your passwords don't match. Please try again.")
      return
    }
    setLoading(true)
    try {
      if (stage === "Login") {
        // On success, App loads the profile and opens the right workspace
        const { error } = await supabase.auth.signInWithPassword({
          email,
          password,
        })
        if (error) setError(friendlyError(error.message))
      } else if (stage === "Registration") {
        const { data, error } = await supabase.auth.signUp({
          email,
          password,
          options: {
            emailRedirectTo: window.location.origin,
            data: {
              full_name: String(values.get("name") ?? "").trim(),
              phone: String(values.get("phone") ?? "").trim(),
              role: role.toLowerCase(),
            },
          },
        })
        if (error) setError(friendlyError(error.message))
        else if (!data.session) setStage("Check Email")
      } else if (stage === "Forgot Password") {
        const { error } = await supabase.auth.resetPasswordForEmail(email, {
          redirectTo: window.location.origin,
        })
        if (error) setError(friendlyError(error.message))
        else setStage("Check Email")
      } else if (stage === "Reset Password") {
        const { error } = await supabase.auth.updateUser({ password })
        if (error) setError(friendlyError(error.message))
        else {
          onPasswordReset()
          setStage("Password Updated")
          await supabase.auth.signOut()
        }
      }
    } catch {
      setError("Could not reach the server. Check your connection and try again.")
    } finally {
      setLoading(false)
    }
  }
  const headings: Record<string, [string, string]> = {
    Login: [
      `Welcome back, ${role.toLowerCase()}.`,
      "A safe school day starts right here.",
    ],
    Registration: [
      "Join the journey.",
      `Create your ${role.toLowerCase()} account.`,
    ],
    "Forgot Password": [
      "Let's get you back in.",
      "Enter your email and we'll send you a link to reset your password.",
    ],
    "Check Email": [
      "Check your inbox.",
      "We've sent you an email. Open the link inside to continue.",
    ],
    "Reset Password": [
      "A fresh start.",
      "Create a password of at least 8 characters.",
    ],
    "Password Updated": [
      "You're all set.",
      "Your password has been changed. Sign in with your new password.",
    ],
  }
  return (
    <main className="auth-stage">
      <section className="auth-story">
        <Logo />
        <div>
          <span className="eyebrow">LITTLE JOURNEYS. BIG PEACE OF MIND.</span>
          <h1>
            Every child.
            <br />
            Every stop.
            <br />
            <em>Safely connected.</em>
          </h1>
          <p>
            Bringing families, drivers and schools together for better mornings
            and safer journeys.
          </p>
          <div className="auth-map">
            <RouteMap multiple />
          </div>
        </div>
        <span className="auth-foot">
          <Icon name="shield" size={17} />
          Designed with their safety at heart.
        </span>
      </section>
      <section className="auth-panel">
        {stage === "Splash" ? (
          <div className="splash">
            <Logo />
            <Icon name="bus" size={100} />
            <h2>Your safe journey starts here.</h2>
            <span className="spinner" />
          </div>
        ) : stage === "Welcome" ? (
          <>
            <span className="eyebrow">WELCOME TO WAYLO</span>
            <h2>
              A better way
              <br />
              to school.
            </h2>
            <p>
              Real connections. Reassuring updates. A little more peace of mind,
              every school day.
            </p>
            <div className="welcome-illustration">
              <Icon name="bus" size={95} />
              <span className="welcome-route" />
              <Icon name="school" size={45} />
            </div>
            <Button onClick={() => setStage("Select Role")} icon="arrow">
              Get started
            </Button>
            <Button kind="secondary" onClick={() => setStage("Select Role")}>
              Sign in
            </Button>
            <button
              className="text-button admin-auth-link"
              onClick={() => {
                setRole("Admin")
                setStage("Login")
              }}
            >
              School administrator? Open web portal{" "}
              <Icon name="arrow" size={15} />
            </button>
            <button className="subtle-link" onClick={() => setStage("Splash")}>
              Replay splash screen
            </button>
          </>
        ) : stage === "Select Role" ? (
          <>
            <button className="back-link" onClick={() => setStage("Welcome")}>
              <Icon name="arrow" size={14} />
              Back
            </button>
            <h2>
              Your journey,
              <br />
              your way.
            </h2>
            <p>Choose how you'd like to connect.</p>
            {(["Parent", "Driver"] as Role[]).map((r) => (
              <button
                className="role-card"
                key={r}
                onClick={() => {
                  setRole(r)
                  setStage("Login")
                }}
              >
                <span
                  className={`metric-icon ${r === "Parent" ? "blue" : "teal"}`}
                >
                  <Icon name={r === "Parent" ? "users" : "bus"} size={25} />
                </span>
                <div>
                  <h3>{r} login</h3>
                  <p>
                    {r === "Parent"
                      ? "Stay close to your child's school journey."
                      : "Your route, your students, your day."}
                  </p>
                  <strong>
                    Continue <Icon name="arrow" size={15} />
                  </strong>
                </div>
              </button>
            ))}
            <button
              className="text-button admin-auth-link"
              onClick={() => {
                setRole("Admin")
                setStage("Login")
              }}
            >
              Open admin web portal <Icon name="arrow" size={14} />
            </button>
          </>
        ) : (
          <>
            <button
              className="back-link"
              onClick={() =>
                setStage(stage === "Login" ? "Select Role" : "Login")
              }
            >
              <Icon name="arrow" size={14} />
              Back
            </button>
            <span className="eyebrow">
              {role.toUpperCase()}{" "}
              {role === "Admin" ? "WEB PORTAL" : "APPLICATION"}
            </span>
            <h2>{headings[stage]?.[0]}</h2>
            <p>{headings[stage]?.[1]}</p>
            {stage === "Password Updated" || stage === "Check Email" ? (
              <Button onClick={() => setStage("Login")}>Back to sign in</Button>
            ) : (
              <form className="stacked-form" onSubmit={submit}>
                {stage === "Registration" && (
                  <Field name="Full name">
                    <input
                      required
                      name="name"
                      autoComplete="name"
                      placeholder="Your full name"
                    />
                  </Field>
                )}
                {["Login", "Registration", "Forgot Password"].includes(
                  stage,
                ) && (
                  <Field name="Email address">
                    <input
                      name="email"
                      type="email"
                      required
                      autoComplete="email"
                      placeholder="you@example.com"
                    />
                  </Field>
                )}
                {stage === "Registration" && (
                  <Field name="Phone number">
                    <input
                      required
                      type="tel"
                      name="phone"
                      placeholder="+1 (555) 000-0000"
                    />
                  </Field>
                )}
                {["Login", "Registration", "Reset Password"].includes(
                  stage,
                ) && (
                  <Field
                    name={
                      stage === "Reset Password" ? "New password" : "Password"
                    }
                  >
                    <span className="password-field">
                      <input
                        name="password"
                        type={show ? "text" : "password"}
                        required
                        minLength={8}
                        autoComplete={
                          stage === "Login" ? "current-password" : "new-password"
                        }
                        placeholder="At least 8 characters"
                      />
                      <button
                        type="button"
                        aria-label={show ? "Hide password" : "Show password"}
                        onClick={() => setShow(!show)}
                      >
                        <Icon name="eye" size={18} />
                      </button>
                    </span>
                  </Field>
                )}
                {["Registration", "Reset Password"].includes(stage) && (
                  <Field name="Confirm password">
                    <input
                      required
                      name="confirm"
                      type={show ? "text" : "password"}
                      minLength={8}
                      placeholder="Re-enter password"
                    />
                  </Field>
                )}
                {stage === "Login" && (
                  <div className="login-options">
                    <label>
                      <input type="checkbox" defaultChecked />
                      Remember me
                    </label>
                    <button
                      type="button"
                      className="text-button"
                      onClick={() => setStage("Forgot Password")}
                    >
                      Forgot password?
                    </button>
                  </div>
                )}
                {stage === "Registration" && (
                  <label className="checkbox-label">
                    <input type="checkbox" required />I accept the terms and
                    privacy policy.
                  </label>
                )}
                {error && (
                  <div className="form-error" role="alert">
                    {error}
                  </div>
                )}
                <Button type="submit" disabled={loading}>
                  {loading
                    ? "Just a moment…"
                    : stage === "Login"
                      ? "Sign in to your workspace"
                      : stage === "Registration"
                        ? "Create account"
                        : stage === "Forgot Password"
                          ? "Send reset link"
                          : "Save new password"}
                </Button>
                {stage === "Login" && (
                  <>
                    {role !== "Admin" && (
                      <p className="register-prompt">
                        New to Waylo?{" "}
                        <button
                          type="button"
                          onClick={() => setStage("Registration")}
                        >
                          Create an account
                        </button>
                      </p>
                    )}
                  </>
                )}
              </form>
            )}
          </>
        )}
        <div className="auth-privacy">
          <Icon name="shield" size={14} />
          Their privacy. Your peace of mind.
        </div>
      </section>
    </main>
  )
}
