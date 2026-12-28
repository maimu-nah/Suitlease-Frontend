import { useState } from "react";
import { AuthContext } from "../src/context/AuthContext";

const accounts = [
  {
    uid: "demo-admin",
    email: "admin@example.test",
    displayName: "Alex Morgan",
    role: "admin",
  },
  {
    uid: "demo-owner",
    email: "owner@example.test",
    displayName: "Maya Khan",
    role: "user",
    ownerStatus: "approved",
  },
  {
    uid: "demo-tenant",
    email: "tenant@example.test",
    displayName: "Jordan Lee",
    role: "member",
  },
  {
    uid: "demo-assistant",
    email: "staff@example.test",
    displayName: "Casey Lin",
    role: "user",
  },
];
const key = "suitlease-preview";
const demoAccess = key + "-assistant";
const stored = sessionStorage.getItem(demoAccess);
if (stored)
  Object.assign(
    accounts.find((a) => a.uid === "demo-assistant"),
    JSON.parse(stored),
  );
const current = () =>
  accounts.find((a) => a.uid === sessionStorage.getItem(key));
export const auth = {};
const disabled = async () => {
  throw Error("Unavailable in preview");
};
export const requireAuth = () => auth;
export default function PreviewProvider({ children }) {
  const [user, setUser] = useState(current);
  async function signIn(email, password) {
    const account = accounts.find(
      (a) => a.email === email.trim().toLowerCase(),
    );
    if (!account || password !== "SuiteDemo!42")
      throw Error("Invalid sample credentials");
    sessionStorage.setItem(key, account.uid);
    setUser(account);
    return { user: account };
  }
  function logOut() {
    sessionStorage.removeItem(key);
    setUser(undefined);
  }
  return (
    <AuthContext.Provider
      value={{
        user,
        loading: false,
        signIn,
        logOut,
        createUser: disabled,
        signInWithGoogle: disabled,
      }}
    >
      <div
        style={{
          background: "#081731",
          color: "white",
          fontSize: 13,
          padding: "6px 12px",
          textAlign: "center",
        }}
      >
        Local simulation · Sample data only ·{" "}
        {user ? (
          <a href="/login" onClick={logOut}>
            Sign out
          </a>
        ) : (
          "Use demo credentials only"
        )}
      </div>
      {children}
    </AuthContext.Provider>
  );
}
const months = Array.from({ length: 6 }, (_, i) => {
  const d = new Date();
  return new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth() - 5 + i, 1))
    .toISOString()
    .slice(0, 7);
});
const units = Array.from({ length: 6 }, (_, i) => ({
  _id: String(i + 1).padStart(24, "0"),
  apartmentNo: "A-" + (i + 1) + "01",
  name: [
    "Oak House",
    "Parkview",
    "Sunrise",
    "Skyline",
    "The Maple",
    "Willow Court",
  ][i],
  rent: 1200 + 100 * i,
  apartmentImage: "/interiors/suite-" + (i + 1) + ".jpg",
  floor: i + 1,
  block: "A",
  description: "Illustrative preview apartment",
  leased: i < 4,
  published: true,
}));
const available = units.filter(unit => !unit.leased);
const records = units.slice(0, 5).map((unit, i) => ({
  ...unit,
  email: i ? "resident" + i + "@example.test" : accounts[2].email,
  createdAt: new Date().toISOString(),
  name: ["Jordan Lee", "Sam Taylor", "Alice Khan", "Noor Ali", "Rae Chen"][i],
  accepted: i < 4 ? true : undefined,
  status: i < 4 ? "checked" : "pending",
}));
const receipts = months.flatMap((month, i) =>
  records.slice(0, [1, 2, 3, 2, 4, 3][i]).map((r) => ({
    invoiceId: r._id + "-" + month,
    date: month + "-01",
    amount: r.rent,
  })),
);
const favorites = new Map<string, Set<string>>();
function saved() {
  const uid = current()?.uid;
  if (!uid) throw Error("Sign in required");
  if (!favorites.has(uid)) favorites.set(uid, new Set());
  return favorites.get(uid)!;
}
export const api = {
  async get(path) {
    if (path === "/favorites") return { data: [...saved()] };
    const user = current();
    const url = new URL(path, "http://localhost");
    const filter = url.searchParams;
    const accountsList = accounts
      .filter(
        (a) =>
          (!filter.get("role") ||
            (filter.get("role") === "owner"
              ? a.ownerStatus === "approved"
              : a.role === filter.get("role"))) &&
          (a.email + " " + a.displayName)
            .toLowerCase()
            .includes((filter.get("q") || "").toLowerCase()),
      )
      .map((a) => ({ ...a, ownership: { status: a.ownerStatus } }));
    const receiptsList = receipts
      .filter(
        (r) => !filter.get("month") || r.date.startsWith(filter.get("month")),
      )
      .map((r) => ({
        ...r,
        email: records.find((a) => r.invoiceId.startsWith(a._id))?.email,
      }))
      .filter(r => [r.email, r.invoiceId].join(" ").toLowerCase().includes((filter.get("q") || "").toLowerCase()))
      .reverse();
    const page = Number(filter.get("page") || 1);
    const data = {
      "/admin/session": {
        full: user?.uid === "demo-admin",
        permissions: user?.adminPermissions || [],
      },
      "/visits/team": { upcoming: [], messages: [] },
      "/admin/accounts": {
        items: accountsList,
        total: accountsList.length,
        pages: 1,
      },
      "/admin/receipts": {
        items: receiptsList.slice((page - 1) * 15, page * 15),
        total: receiptsList.length,
        amount: receiptsList.reduce((sum, r) => sum + r.amount, 0),
        pages: Math.ceil(receiptsList.length / 15),
      },
      "/admin/summary": {
        accounts: accounts.length,
        members: 1,
        owners: 1,
        apartments: units.length,
        approvals: 0,
        listings: 0,
        requests: records.slice(4).length,
        inquiries: 0,
        months: months.map((month) => {
          const rows = receipts.filter((r) => r.date.startsWith(month));
          return {
            month,
            amount: rows.reduce((sum, r) => sum + r.amount, 0),
            count: rows.length,
          };
        }),
      },
      "/users/role": user,
      "/users": accounts,
      "/users?role=member": [accounts[2]],
      "/apartments": { apartments: available, total: available.length },
      "/apartments?limit=1": { total: available.length },
      "/apartment-options": { blocks: ["A"], floors: available.map(unit => unit.floor) },
      "/tenant/dashboard": {
        months,
        month: months[5],
        activeId: units[0]._id,
        agreements: [records[0]],
        payments: receipts
          .filter((p) => p.invoiceId.startsWith(units[0]._id))
          .reverse(),
      },
      "/owner/dashboard": {
        months,
        records,
        receipts: receipts.slice().reverse(),
      },
      "/portfolio": {
        buildings: [{ _id: "demo", name: "Oak House", address: "Dhaka" }],
        units,
      },
      "/visits": {
        upcoming: [
          {
            ...units[4],
            unitId: units[4]._id,
            demo: true,
            start: new Date(Date.now() + 86400000).toISOString(),
          },
        ],
        messages: [],
      },
      "/property-review": { all: units.map(unit => ({ ...unit, assigned: true })), rented: units.filter(unit => unit.leased), owners: [], unassigned: [], pending: [] },
      "/api/agreements/pending": records.slice(4),
      "/api/agreements": records[0],
      "/api/payments": receipts,
      "/announcements": [],
      "/coupons": [],
      "/owner-access/team": [
        {
          ...accounts[1],
          name: accounts[1].displayName,
          ownership: {
            reference: "sample",
            status: "approved",
            requestedAt: months[0] + "-01",
          },
        },
      ],
      "/listing-requests/team": [],
    };
    if (path.startsWith("/users/") && path !== "/users/role")
      return { data: user };
    if (path.startsWith("/apartments/"))
      return { data: units.find((u) => path.endsWith(u._id)) };
    return { data: data[path] ?? data[url.pathname] ?? [] };
  },
  post: async (path, body) => {
    if (path === "/users" && current()) return { data: {} };
    if (
      path === "/admin/permissions" &&
      current()?.uid === "demo-admin" &&
      body.uid === "demo-assistant"
    ) {
      const account = accounts.find((a) => a.uid === body.uid);
      account.role = body.permissions.length ? "admin" : "user";
      account.adminRevision = body.permissions.length
        ? crypto.randomUUID()
        : undefined;
      account.adminPermissions = body.permissions;
      account.adminHistory = [
        {
          at: new Date().toISOString(),
          by: current().email,
          permissions: body.permissions,
        },
      ];
      sessionStorage.setItem(demoAccess, JSON.stringify(account));
      return { data: {} };
    }
    return disabled();
  },
  patch: disabled,
  put: async path => path.startsWith("/favorites/") ? saved().add(path.split("/").pop()) : disabled(),
  delete: async path => path.startsWith("/favorites/") ? saved().delete(path.split("/").pop()) : disabled(),
};
export const publicApi = api;
