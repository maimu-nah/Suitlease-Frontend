import { useEffect, useState } from "react";
import { api } from "../../api";
import useAuth from "../../hooks/useAuth";
import { User } from "../../types";

interface AdminStates{
  totalRooms:number;
  totalUsers:number;
  members:number;
}

const AdminProfile = () => {
  const { user } = useAuth();
  const [adminData, setAdminData] = useState<User | null>(null);
  const [stats, setStats] = useState<AdminStates | null>(null);

  const [failed, setFailed] = useState(false);
  useEffect(() => {
    if (!user?.email) return;
    const controller = new AbortController();
    const config = { signal: controller.signal };
    Promise.all([
      api.get<User>("/users/" + encodeURIComponent(user.email), config),
      api.get<User[]>("/users", config),
      api.get("/apartments?limit=1", config),
    ]).then(([profile, users, rooms]) => {
      if (controller.signal.aborted) return;
      setAdminData(profile.data);
      setStats({
        totalRooms: rooms.data.total,
        totalUsers: users.data.length,
        members: users.data.filter(account => account.role === "member").length,
      });
    }).catch(() => {
      if (!controller.signal.aborted) setFailed(true);
    });
    return () => controller.abort();
  }, [user]);

  if (failed) return <p role="alert">Could not load the admin dashboard.</p>;
  if (!adminData || !stats) {
    return <div className="text-center mt-10">Loading admin profile...</div>;
  }

  return (
    <div className="max-w-md mx-auto bg-white shadow-md rounded-2xl p-6 mt-6">
      <h2 className="text-2xl font-semibold mb-4 text-center">Admin Profile</h2>
      <div className="space-y-3">
        <div><span className="font-medium">Name:</span> {adminData.displayName || adminData.name}</div>
        <div><span className="font-medium">Email:</span> {adminData.email}</div>
        <div><span className="font-medium">Role:</span> {adminData.role}</div>

        <hr className="my-3" />
        <div><span className="font-medium">Total Rooms:</span> {stats.totalRooms}</div>
        <div><span className="font-medium">Total Users:</span> {stats.totalUsers}</div>
        <div><span className="font-medium">Members:</span> {stats.members}</div>
      </div>
    </div>
  );
};

export default AdminProfile;

