import { Outlet } from "react-router";
import Sidebar from "./Sidebar";
import { UserRole } from "../../types";

export default function DashboardLayout({ role }: { role: UserRole }) {
  return (
    <div className="flex">
      <Sidebar role={role} />
      <div className="flex-1 p-4">
        <Outlet context={{ role }} />
      </div>
    </div>
  );
}
