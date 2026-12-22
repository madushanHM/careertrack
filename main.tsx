import { sampleJobs } from "./sample.js";
import React, { useState, useEffect, useRef } from "react";
import { createRoot } from "react-dom/client";
import { createClient, SupabaseClient } from "@supabase/supabase-js";
import {
  LayoutDashboard,
  BriefcaseBusiness,
  Columns3,
  CalendarDays,
  History,
  Download,
  Plus,
  Search,
  ArrowRight,
  LogOut,
  ChevronLeft,
  ChevronRight,
  Menu,
  X,
  Trash2,
  ExternalLink,
  Video,
  Clock3,
  Gift,
  Send,
  ChartNoAxesColumnIncreasing,
} from "lucide-react";
import {
  siStripe,
  siNotion,
  siLinear,
  siSpotify,
  siGoogle,
  siAirbnb,
  siVercel,
  siDropbox,
  siGithub,
} from "simple-icons";
import "@fontsource-variable/inter";
import "./style.css";
const stages = [
  "Saved",
  "Applied",
  "Interview",
  "Offer",
  "Accepted",
  "Rejected",
];
const colors = [
  "#b0b2bf",
  "#76abff",
  "#bc98ff",
  "#ffbf60",
  "#61eab5",
  "#ff828e",
];
const pages = ["Dashboard", "Applications", "Board", "Calendar", "Activity"];
const icons = [
  LayoutDashboard,
  BriefcaseBusiness,
  Columns3,
  CalendarDays,
  History,
];
const publicDemo = new URLSearchParams(location.search).get("demo") === "1";
const exitDemo = () => location.replace("/");
const blank = {
  company: "",
  title: "",
  location: "",
  salary: "",
  url: "",
  notes: "",
  stage: "Saved",
  deadline: "",
  interview: "",
};
type Job = typeof blank & { id: string; created: string; updated: string };
type Entry = { message: string; id: string; created: string };
const local = (d: Date) =>
  new Date(+d - d.getTimezoneOffset() * 60000).toISOString().slice(0, 16);
const day = (d: Date) => local(d).slice(0, 10);
const short = (s: string) =>
  new Date(s).toLocaleDateString("en-US", { month: "short", day: "numeric" });
const name = (email: string) =>
  email === "guest" ? "Alex Morgan" : email.split("@")[0];
let client: SupabaseClient | undefined;
async function api(
  path: string,
  data?: unknown,
  method = data ? "POST" : "GET",
) {
  const token = client
    ? (await client.auth.getSession()).data.session?.access_token
    : sessionStorage.token;
  const r = await fetch("/api/" + path, {
    method,
    headers: {
      "Content-Type": "application/json",
      Authorization: "Bearer " + token,
    },
    body: JSON.stringify(data),
  });
  if (r.status === 401 && !client && sessionStorage.token) {
    sessionStorage.clear();
    sessionStorage.out = "1";
    location.reload();
  }
  if (!r.ok)
    throw Error(
      r.status === 401
        ? "Sign in again or check your credentials."
        : r.status === 400
          ? "Check the fields and URL."
          : "Request failed. Refresh and retry.",
    );
  return r.status === 204 ? null : r.json();
}
function Brand() {
  return (
    <strong className="brand">
      <ChartNoAxesColumnIncreasing strokeWidth={3.8} />
      CareerTrack
    </strong>
  );
}
function Root() {
  const [email, user] = useState(""),
    [ready, set] = useState(false),
    [register, toggle] = useState(false),
    [error, msg] = useState("");
  async function enter(action: string, data = {}) {
    const r = await api("auth/" + action, data);
    sessionStorage.token = r.token;
    sessionStorage.email = r.email;
    user(r.email);
  }
  useEffect(() => {
    (async () => {
      const config = await api("config");
      if (config.demo) {
        if (sessionStorage.token) user(sessionStorage.email);
        else if (!sessionStorage.out) await enter("guest");
      } else {
        client = createClient(config.url, config.key);
        client.auth.onAuthStateChange((_, s) => user(s?.user.email || ""));
      }
      set(true);
    })().catch((e) => msg(e.message));
  }, []);
  async function logout() {
    try {
      if (client) {
        const { error } = await client.auth.signOut();
        if (error) throw error;
      } else await api("auth/logout", {});
      sessionStorage.clear();
      sessionStorage.out = "1";
      msg("");
      toggle(false);
      user("");
    } catch (e) {
      alert(String(e));
    }
  }
  if (email) return <Workspace key={email} email={email} logout={logout} />;
  return (
    <main className="auth panel">
      <Brand />
      {ready && (
        <form
          onSubmit={async (e) => {
            e.preventDefault();
            msg("");
            const data = Object.fromEntries(new FormData(e.currentTarget)) as {
              email: string;
              password: string;
            };
            try {
              if (client) {
                const { data: result, error } = register
                  ? await client.auth.signUp(data)
                  : await client.auth.signInWithPassword(data);
                if (error) throw error;
                if (!result.session)
                  msg("Check your email to confirm your account.");
              } else await enter(register ? "register" : "login", data);
            } catch (e) {
              msg(String(e));
            }
          }}
        >
          <h1>{register ? "Create account" : "Sign in"}</h1>
          <label>
            Email
            <input name="email" type="email" required maxLength={254} />
          </label>
          <label>
            Password
            <input
              name="password"
              type="password"
              required
              minLength={10}
              maxLength={128}
              placeholder="At least 10 characters"
            />
          </label>
          <button className="primary">
            {register ? "Register" : "Sign in"}
          </button>
          <button
            type="button"
            onClick={() => {
              toggle(!register);
              msg("");
            }}
          >
            {register ? "Back to sign in" : "Create account"}
          </button>
          {!register && (
            <button
              type="button"
              className="demo-link"
              onClick={() => location.assign("/?demo=1")}
            >
              Explore demo <ArrowRight />
            </button>
          )}
        </form>
      )}
      <p role="alert">{error}</p>
    </main>
  );
}
function Logo({ company: c }: { company: string }) {
  const logos: Record<string, typeof siStripe> = {
    Stripe: siStripe,
    Linear: siLinear,
    Notion: siNotion,
    Spotify: siSpotify,
    Google: siGoogle,
    Airbnb: siAirbnb,
    Vercel: siVercel,
    Dropbox: siDropbox,
    GitHub: siGithub,
  };
  const l = Object.hasOwn(logos, c) ? logos[c] : null;
  return (
    <span
      className="logo"
      style={{
        background:
          c === "Stripe"
            ? "#6656ff"
            : c === "Linear"
              ? "#565acb"
              : l && c !== "Spotify"
                ? "white"
                : "#1c1c20",
      }}
    >
      {c === "Figma" ? (
        <svg viewBox="0 0 20 30">
          {["#fa5436", "#ff897c", "#a259ff", "#1abcfe", "#0acf83"].map(
            (fill, i) => (
              <rect
                key={i}
                fill={fill}
                x={(i % 2) * 10}
                y={Math.floor(i / 2) * 10}
                width="10"
                height="10"
                rx="5"
              />
            ),
          )}
        </svg>
      ) : l ? (
        <svg
          viewBox="0 0 24 24"
          fill={
            ["Stripe", "Linear"].includes(c)
              ? "white"
              : c === "GitHub"
                ? "black"
                : "#" + l.hex
          }
        >
          <path d={l.path} />
        </svg>
      ) : (
        c[0]
      )}
    </span>
  );
}
function Badge({ stage }: { stage: string }) {
  return (
    <span className="badge" style={{ color: colors[stages.indexOf(stage)] }}>
      <i />
      {stage}
    </span>
  );
}
function stats(jobs: Job[]) {
  return (
    <section className="stats">
      {["Total applications", "Applied", "Interviews", "Offers"].map(
        (label, i) => {
          const Icon = [BriefcaseBusiness, Send, Video, Gift][i],
            color = i ? colors[i] : colors[4];
          const list = jobs.filter((j) => !i || j.stage === stages[i]);
          const week = list.filter(
            (j) => Date.now() - Date.parse(j.created) < 7 * 86400000,
          ).length;
          const counts = Array.from(
            { length: 16 },
            (_, k) =>
              list.filter(
                (j) =>
                  Date.now() - Date.parse(j.created) > (15 - k) * 2 * 86400000,
              ).length,
          );
          const points = counts
            .map(
              (v, k) =>
                k * 6 + "," + (38 - (32 * v) / Math.max(1, list.length)),
            )
            .join(" ");
          return (
            <article key={label} className="panel" style={{ color }}>
              <div className="row">
                <span className="tile">
                  <Icon />
                </span>
                <b>{label}</b>
              </div>
              <strong>{list.length}</strong>
              <small>
                <em>+{week}</em> this week
              </small>
              <svg
                className="spark"
                viewBox="0 0 90 44"
                aria-label="Cumulative records created through the last 30 days"
              >
                <defs>
                  <linearGradient id={"g" + i} x2="0" y2="1">
                    <stop stopColor={color} stopOpacity=".29" />
                    <stop offset="100%" stopColor={color} stopOpacity="0" />
                  </linearGradient>
                </defs>
                <polygon
                  points={"0,44 " + points + " 90,44"}
                  fill={"url(#g" + i + ")"}
                />
                <polyline
                  points={points}
                  stroke={color}
                  fill="none"
                  strokeWidth="2"
                  strokeLinejoin="round"
                />
              </svg>
            </article>
          );
        },
      )}
    </section>
  );
}
function csv(jobs: Job[]) {
  const fields = [...Object.keys(blank), "created", "updated"] as (keyof Job)[];
  const encode = (s: string) =>
    '"' +
    (/^[\s]*[=+@-]|^[\t\r\n]/.test(s) ? "'" : "") +
    s.replaceAll('"', '""') +
    '"';
  const a = document.createElement("a");
  a.href = URL.createObjectURL(
    new Blob(
      [
        [
          fields.join(","),
          ...jobs.map((j) => fields.map((f) => encode(j[f] || "")).join(",")),
        ].join("\r\n"),
      ],
      { type: "text/csv" },
    ),
  );
  a.download = "CareerTrack.csv";
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 1000);
}
function description(action: string, j: Job) {
  return action + " " + j.title + " at " + j.company + " · " + j.stage;
}
function Workspace({ email, logout }: { email: string; logout: () => void }) {
  const [jobs, load] = useState<Job[]>([]),
    [events, history] = useState<Entry[]>([]),
    [page, go] = useState(0),
    [menu, open] = useState(false),
    [editing, edit] = useState<Partial<Job> | null>(null),
    [error, msg] = useState(""),
    [q, query] = useState(""),
    [filter, stage] = useState(""),
    [sort, order] = useState("Recent"),
    [month, setMonth] = useState(new Date()),
    [busy, lock] = useState(false),
    [loaded, ready] = useState(false);
  const dialog = useRef<HTMLDialogElement>(null);
  async function refresh() {
    if (publicDemo) {
      const samples = sampleJobs(stages).map((j) => ({
        ...j,
        deadline: j.deadline ?? "",
        interview: j.interview ?? "",
      }));
      load(samples);
      history(
        samples.map((j) => ({
          id: crypto.randomUUID(),
          created: j.created,
          message: description("Added", j),
        })),
      );
      ready(true);
      return;
    }
    const [j, h] = await Promise.all([api("applications"), api("activity")]);
    load(j);
    history(h.sort((a: Entry, b: Entry) => b.created.localeCompare(a.created)));
    ready(true);
  }
  useEffect(() => {
    refresh().catch((e) => msg(e.message));
  }, []);
  useEffect(() => {
    if (editing) dialog.current?.showModal();
  }, [editing]);
  function navigate(i: number) {
    go(i);
    open(false);
    query("");
    stage("");
    window.scrollTo(0, 0);
  }
  async function save(j: Partial<Job>, del = false) {
    if (busy) return;
    lock(true);
    msg("");
    const data = Object.fromEntries(
      Object.keys(blank).map((k) => [k, j[k as keyof Job] ?? ""]),
    );
    try {
      if (publicDemo) {
        const now = new Date().toISOString();
        const prev = jobs.find((x) => x.id === j.id);
        const record: Job = {
          ...blank,
          ...j,
          id: j.id || crypto.randomUUID(),
          created: prev?.created || now,
          updated: now,
        };
        if (
          !record.title.trim() ||
          !record.company.trim() ||
          (record.url && !/^https?:\/\/\S+$/.test(record.url))
        )
          throw Error("Check the fields and URL.");
        if (record.interview)
          record.interview = new Date(record.interview).toISOString();
        const rest = jobs.filter((x) => x.id !== record.id);
        load(del ? rest : [record, ...rest]);
        const action = del
          ? "Deleted"
          : !prev
            ? "Added"
            : prev.stage !== record.stage
              ? "Moved"
              : "Updated";
        history([
          {
            id: crypto.randomUUID(),
            created: now,
            message: description(action, record),
          },
          ...events,
        ]);
        edit(null);
        return;
      }
      await api(
        "applications" + (j.id ? "/" + j.id : ""),
        del
          ? undefined
          : {
              ...data,
              interview: data.interview
                ? new Date(data.interview).toISOString()
                : null,
              deadline: data.deadline || null,
            },
        del ? "DELETE" : j.id ? "PUT" : "POST",
      );
      edit(null);
      await refresh();
    } catch (e) {
      msg(String(e));
    } finally {
      lock(false);
    }
  }
  const visible = jobs
    .filter(
      (j) =>
        (!filter || j.stage === filter) &&
        [j.company, j.title, j.location, j.notes]
          .join(" ")
          .toLowerCase()
          .includes(q.toLowerCase()),
    )
    .sort((a, b) =>
      sort === "Company"
        ? a.company.localeCompare(b.company)
        : sort === "Deadline"
          ? (a.deadline || "z").localeCompare(b.deadline || "z")
          : Date.parse(b.updated) - Date.parse(a.updated),
    );
  const now = new Date(),
    today = day(now),
    year = month.getFullYear(),
    m = month.getMonth();
  const dates = jobs
    .flatMap((j) => [
      ...(j.interview
        ? [{ j, date: local(new Date(j.interview)), type: "Interview" }]
        : []),
      ...(j.deadline
        ? [{ j, date: j.deadline + "T23:59", type: "Deadline" }]
        : []),
    ])
    .sort((a, b) => a.date.localeCompare(b.date));
  function agenda(list: typeof dates) {
    return list.length ? (
      list.map(({ date, j, type }) => (
        <button className="event" key={j.id + type} onClick={() => edit(j)}>
          <span className="day">
            {new Date(date).toLocaleString("en-US", { month: "short" })}
            <b>{date.slice(8, 10)}</b>
          </span>
          <span>
            <b>{j.company}</b>
            <small>
              {type === "Interview" ? (
                <Video color={colors[2]} />
              ) : (
                <Clock3 color={colors[3]} />
              )}
              {type}
              {type === "Interview"
                ? " · " +
                  new Date(date).toLocaleTimeString("en-US", {
                    hour: "numeric",
                    minute: "2-digit",
                  })
                : ""}
            </small>
          </span>
        </button>
      ))
    ) : (
      <p>No scheduled events</p>
    );
  }
  const counts = stages.map((s) => jobs.filter((j) => j.stage === s).length);
  let start = 0;
  const ring = counts
    .map((n, i) => {
      const prev = start;
      start += (360 * n) / (jobs.length || 1);
      return colors[i] + " " + prev + "deg " + start + "deg";
    })
    .join(",");
  return (
    <>
      <header>
        <button aria-label="Menu" onClick={() => open(true)}>
          <Menu />
        </button>
        <Brand />
      </header>
      {menu && (
        <button
          className="overlay"
          aria-label="Close navigation"
          onClick={() => open(false)}
        />
      )}
      <aside className={menu ? "show" : ""}>
        <Brand />
        <small>Workspace</small>
        {pages.map((p, i) => {
          const I = icons[i];
          return (
            <button
              key={i}
              aria-current={page === i ? "page" : undefined}
              onClick={() => navigate(i)}
            >
              <I />
              {p}
            </button>
          );
        })}
        <footer>
          <span className="avatar">
            {name(email)
              .split(" ")
              .map((w) => w[0])
              .join("")
              .toUpperCase()}
          </span>
          <div>
            {name(email)}
            <small>{email === "guest" ? "Demo account" : email}</small>
          </div>
          <button
            aria-label={publicDemo ? "Leave demo" : "Log out"}
            title={publicDemo ? "Exit demo" : "Log out"}
            onClick={logout}
          >
            <LogOut />
          </button>
        </footer>
      </aside>
      <main>
        {publicDemo && (
          <div className="demo-bar">
            <span>
              <b>Demo mode</b> · Sample data resets on refresh
            </span>
            <button onClick={() => location.reload()}>Reset</button>
            <button onClick={exitDemo}>
              Exit demo <ArrowRight />
            </button>
          </div>
        )}
        <section className="top">
          <div>
            <h1>{pages[page]}</h1>
            <div className="muted">
              {now.toLocaleDateString("en-US", {
                weekday: "long",
                month: "long",
                day: "numeric",
                year: "numeric",
              })}
            </div>
          </div>
          <div className="row">
            <button className="outline" onClick={() => csv(jobs)}>
              <Download />
              Export CSV
            </button>
            <button className="primary" onClick={() => edit(blank)}>
              <Plus />
              Add application
            </button>
          </div>
        </section>
        {error && !editing && <p role="alert">{error}</p>}
        {!loaded ? (
          "Loading…"
        ) : (
          <>
            {!page && stats(jobs)}
            {(page === 1 || page === 2) && (
              <section className="row tools">
                <label className="search">
                  <Search />
                  <input
                    type="search"
                    placeholder="Search applications"
                    aria-label="Search"
                    value={q}
                    onChange={(e) => query(e.target.value)}
                  />
                </label>
                <select
                  aria-label="Filter stage"
                  value={filter}
                  onChange={(e) => stage(e.target.value)}
                >
                  <option value="">All stages</option>
                  {stages.map((s) => (
                    <option key={s}>{s}</option>
                  ))}
                </select>
                <select
                  aria-label="Sort"
                  value={sort}
                  onChange={(e) => order(e.target.value)}
                >
                  {["Recent", "Company", "Deadline"].map((s) => (
                    <option key={s}>{s}</option>
                  ))}
                </select>
              </section>
            )}
            {page < 2 && (
              <section className={!page ? "dashboard" : ""}>
                <div className="panel list">
                  <h2>
                    {page ? "All applications" : "Recent applications"}
                    {!page && (
                      <button onClick={() => navigate(1)}>
                        View all <ArrowRight />
                      </button>
                    )}
                  </h2>
                  <div className="line labels">
                    <span>Position</span>
                    <span>Stage</span>
                    <span>Updated</span>
                  </div>
                  {visible.slice(0, page ? undefined : 8).map((j) => (
                    <button className="line" key={j.id} onClick={() => edit(j)}>
                      <span className="row">
                        <Logo company={j.company} />
                        <span>
                          <b>{j.title}</b>
                          <small>{j.company}</small>
                        </span>
                      </span>
                      <Badge stage={j.stage} />
                      <small>{short(j.updated)}</small>
                      <ChevronRight />
                    </button>
                  ))}
                  {!visible.length && <p>No applications found</p>}
                </div>
                {!page && (
                  <div className="side">
                    <div className="panel">
                      <h2>
                        Upcoming
                        <button
                          aria-label="View calendar"
                          onClick={() => navigate(3)}
                        >
                          <CalendarDays />
                        </button>
                      </h2>
                      {agenda(
                        dates.filter((d) => d.date >= local(now)).slice(0, 3),
                      )}
                    </div>
                    <div className="panel">
                      <h2>Application stages</h2>
                      <div className="breakdown">
                        <div
                          className="ring"
                          style={{
                            background: jobs.length
                              ? "conic-gradient(" + ring + ")"
                              : "#222",
                          }}
                        >
                          <div>
                            {jobs.length}
                            <small>Total</small>
                          </div>
                        </div>
                        <div>
                          {stages.map((s, i) => (
                            <div className="legend" key={s}>
                              <i style={{ color: colors[i] }} />
                              {s}
                              <b>{counts[i]}</b>
                            </div>
                          ))}
                        </div>
                      </div>
                    </div>
                  </div>
                )}
              </section>
            )}
            {page === 2 && (
              <section className="board">
                {stages
                  .filter((s) => !filter || s === filter)
                  .map((s) => (
                    <div
                      className="panel"
                      key={s}
                      onDragOver={(e) => e.preventDefault()}
                      onDrop={(e) => {
                        const j = jobs.find(
                          (j) => j.id === e.dataTransfer.getData("text/plain"),
                        );
                        if (j && j.stage !== s) save({ ...j, stage: s });
                      }}
                    >
                      <h2>
                        <Badge stage={s} />
                        <button
                          aria-label={"Add to " + s}
                          onClick={() => edit({ ...blank, stage: s })}
                        >
                          <Plus />
                        </button>
                      </h2>
                      {visible
                        .filter((j) => j.stage === s)
                        .map((j) => (
                          <button
                            key={j.id}
                            className="card"
                            draggable
                            onDragStart={(e) =>
                              e.dataTransfer.setData("text/plain", j.id)
                            }
                            onClick={() => edit(j)}
                          >
                            <span className="row">
                              <Logo company={j.company} />
                              {j.company}
                            </span>
                            <b>{j.title}</b>
                            <small>{j.location}</small>
                          </button>
                        ))}
                    </div>
                  ))}
              </section>
            )}
            {page === 3 && (
              <section className="panel calendar">
                <h2>
                  <button
                    aria-label="Previous month"
                    onClick={() => setMonth(new Date(year, m - 1, 1))}
                  >
                    <ChevronLeft />
                  </button>
                  {month.toLocaleString("en-US", {
                    month: "long",
                    year: "numeric",
                  })}
                  <button
                    aria-label="Next month"
                    onClick={() => setMonth(new Date(year, m + 1, 1))}
                  >
                    <ChevronRight />
                  </button>
                </h2>
                <div className="grid">
                  {"SMTWTFS".split("").map((w, i) => (
                    <b key={i}>{w}</b>
                  ))}
                  {Array.from(
                    { length: new Date(year, m + 1, 0).getDate() },
                    (_, i) => {
                      const d = day(new Date(year, m, i + 1));
                      return (
                        <div
                          key={d}
                          style={
                            i
                              ? {}
                              : {
                                  gridColumnStart:
                                    new Date(year, m, 1).getDay() + 1,
                                }
                          }
                          className={today === d ? "today" : ""}
                        >
                          {i + 1}
                          {dates
                            .filter((x) => x.date.startsWith(d))
                            .map((x) => (
                              <button
                                key={x.j.id + x.type}
                                onClick={() => edit(x.j)}
                                title={x.j.company + " " + x.type}
                              >
                                <i
                                  style={{
                                    color:
                                      x.type === "Interview"
                                        ? colors[2]
                                        : colors[3],
                                  }}
                                />
                                <span>{x.j.company}</span>
                              </button>
                            ))}
                        </div>
                      );
                    },
                  )}
                </div>
                {agenda(
                  dates.filter((x) =>
                    x.date.startsWith(day(month).slice(0, 7)),
                  ),
                )}
              </section>
            )}
            {page === 4 && (
              <section className="panel">
                {events.map((h) => (
                  <p key={h.id}>
                    {h.message}
                    <small>{new Date(h.created).toLocaleString()}</small>
                  </p>
                ))}
                {!events.length && <p>No activity yet</p>}
              </section>
            )}
          </>
        )}
      </main>
      {editing && (
        <dialog
          ref={dialog}
          aria-label="Application"
          onCancel={() => edit(null)}
        >
          <form
            onSubmit={(e) => {
              e.preventDefault();
              save({
                ...editing,
                ...Object.fromEntries(new FormData(e.currentTarget)),
              });
            }}
          >
            <h2>
              {editing.id ? "Edit" : "Add"} application
              <button
                type="button"
                aria-label="Close"
                onClick={() => edit(null)}
              >
                <X />
              </button>
            </h2>
            <div className="fields">
              {(
                [
                  "company",
                  "title",
                  "location",
                  "salary",
                  "url",
                  "stage",
                  "interview",
                  "deadline",
                  "notes",
                ] as const
              ).map((k, i) => (
                <label key={k}>
                  {
                    [
                      "Company",
                      "Job title",
                      "Location",
                      "Salary",
                      "Application URL",
                      "Stage",
                      "Interview (local time)",
                      "Application deadline",
                      "Notes",
                    ][i]
                  }
                  {k === "stage" ? (
                    <select name={k} defaultValue={editing.stage}>
                      {stages.map((s) => (
                        <option key={s}>{s}</option>
                      ))}
                    </select>
                  ) : k === "notes" ? (
                    <textarea
                      name={k}
                      maxLength={5000}
                      defaultValue={editing.notes}
                    />
                  ) : (
                    <input
                      name={k}
                      required={i < 2}
                      maxLength={[100, 150, 150, 80, 2000][i]}
                      type={
                        k === "url"
                          ? "url"
                          : k === "deadline"
                            ? "date"
                            : k === "interview"
                              ? "datetime-local"
                              : "text"
                      }
                      defaultValue={
                        k === "interview" && editing[k]
                          ? local(new Date(editing[k]))
                          : editing[k] || ""
                      }
                    />
                  )}
                  {k === "url" &&
                    editing.url &&
                    /^https?:\/\//.test(editing.url) && (
                      <a target="_blank" rel="noreferrer" href={editing.url}>
                        Open listing <ExternalLink />
                      </a>
                    )}
                </label>
              ))}
            </div>
            {error && <p role="alert">{error}</p>}
            <div className="row">
              {editing.id && (
                <button
                  type="button"
                  disabled={busy}
                  onClick={() =>
                    confirm("Delete this application?") && save(editing, true)
                  }
                >
                  <Trash2 /> Delete
                </button>
              )}
              <button className="primary" disabled={busy}>
                Save application
              </button>
            </div>
          </form>
        </dialog>
      )}
    </>
  );
}
createRoot(document.getElementById("root")!).render(
  publicDemo ? <Workspace email="guest" logout={exitDemo} /> : <Root />,
);
