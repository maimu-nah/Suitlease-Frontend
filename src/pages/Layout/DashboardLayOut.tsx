import { Outlet } from "react-router";
import Sidebar from "./Sidebar";
import { UserRole } from "../../types";

export default function DashboardLayout({ role }: { role: UserRole }) {
  return (
    <div className="flex flex-col md:flex-row">
      <Sidebar role={role} />
      <div className="min-w-0 flex-1 p-4">
        <Outlet context={{ role }} />
      </div>
    </div>
  );
}
