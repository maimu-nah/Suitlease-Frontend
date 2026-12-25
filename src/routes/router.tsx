import { createBrowserRouter, Navigate, useLocation, Link } from "react-router";

import MainLayout from "../pages/Layout/MainLayout";
import Home from "../pages/Home/Home";
import Apartments from "../pages/Apartments/Apartments";
import Visits from "../pages/Apartments/Visits";
import Login from "../pages/Authentication/Login";
import Register from "../pages/Authentication/Register";
import Notifications from "../pages/DashBoard/Notifications";
import PrivateRoute from "./Privateroute";
import RoleRoute from "./RoleRoute";
import DashboardRedirect from "../pages/Layout/DashboardRedirect";

// Admin Dashboard Pages
import MakeAnnouncement from "../pages/DashBoard/MakeAnnouncement";
import AgreementRequests from "../pages/DashBoard/AgreementRequests";
import ManageCoupon from "../pages/DashBoard/ManageCoupon";
import About from "../pages/About";
import AccountPage from "../pages/DashBoard/AccountPage";
import AddReview from "../pages/AddReview";

function ApartmentRedirect() {
  const { search } = useLocation();
  return <Navigate replace to={{ pathname: "/apartments", search }} />;
}

const router = createBrowserRouter([
  {
    path: "/",
    element: <Home></Home>,
    children: [
      {
        index: true,
        element: <MainLayout></MainLayout>,
      },
      {
        path: "saved-apartments",
        lazy: async () => ({
          Component: (await import("../pages/Apartments/SavedApartments"))
            .default,
        }),
      },
      {
        path: "visits",
        element: (
          <PrivateRoute>
            <Visits />
          </PrivateRoute>
        ),
      },
      {
        path: "agreements",
        element: (
          <PrivateRoute>
            <AccountPage section="agreements" />
          </PrivateRoute>
        ),
      },
      {
        path: "payments",
        element: (
          <PrivateRoute>
            <AccountPage section="payments" />
          </PrivateRoute>
        ),
      },
      {
        path: "notifications",
        element: (
          <PrivateRoute>
            <Notifications />
          </PrivateRoute>
        ),
      },
      {
        path: "apartment/:id",
        lazy: async () => ({
          Component: (await import("../pages/Apartments/ApartmentDetails"))
            .default,
        }),
      },
      {
        path: "apartment",
        element: <ApartmentRedirect />,
      },
      {
        path: "apartments",
        element: <Apartments />,
      },
      {
        path: "about",
        element: <About></About>,
      },
      {
        path: "for-owners",
        lazy: async () => ({
          Component: (await import("../pages/ForOwners")).default,
        }),
      },
      {
        path: "addReview",
        element: (
          <PrivateRoute>
            <AddReview></AddReview>
          </PrivateRoute>
        ),
      },
    ],
  },
  {
    path: "*",
    element: (
      <main className="grid min-h-screen place-content-center gap-5 text-center">
        <h1 className="text-2xl font-semibold sm:text-3xl">
          404 — Page not found
        </h1>
        <Link className="underline" to="/">
          Back to home
        </Link>
      </main>
    ),
  },
  {
    path: "/login",
    element: <Login />,
  },
  {
    path: "/register",
    element: <Register />,
  },

  {
    path: "dashboard",
    element: (
      <PrivateRoute>
        <DashboardRedirect />
      </PrivateRoute>
    ),
  },

  {
    path: "dashboard/owner",
    lazy: async () => {
      const { default: OwnerAccess } =
        await import("../pages/DashBoard/OwnerAccess");
      return {
        Component: () => (
          <PrivateRoute>
            <OwnerAccess />
          </PrivateRoute>
        ),
      };
    },
  },
  ...["user", "member"].map((role) => ({
    path: "dashboard/" + role + "/:section?",
    lazy: async () => {
      const { default: TenantDashboard } =
        await import("../pages/DashBoard/TenantDashboard");
      return {
        Component: () => (
          <PrivateRoute>
            <TenantDashboard />
          </PrivateRoute>
        ),
      };
    },
  })),

  // Admin Dashboard
  {
    path: "dashboard/admin",
    lazy: async () => {
      const { default: AdminDashboard } =
        await import("../pages/DashBoard/AdminDashboard");
      return {
        Component: () => (
          <PrivateRoute>
            <RoleRoute allowedRole="admin">
              <AdminDashboard />
            </RoleRoute>
          </PrivateRoute>
        ),
      };
    },
    children: [
      {
        index: true,
        lazy: async () => ({
          Component: (await import("../pages/DashBoard/AdminDashboard"))
            .Overview,
        }),
      },
      {
        path: "profile",
        lazy: async () => ({
          Component: (await import("../pages/DashBoard/AdminDashboard"))
            .AdminAccount,
        }),
      },
      {
        path: "properties",
        lazy: async () => {
          const { default: PropertyManager } =
            await import("../pages/DashBoard/PropertyManager");
          const { ListingAudit } =
            await import("../pages/DashBoard/AdminDashboard");
          return {
            Component: () => (
              <>
                <PropertyManager admin />
                <ListingAudit />
              </>
            ),
          };
        },
      },
      {
        path: "owners",
        lazy: async () => ({
          Component: (await import("../pages/DashBoard/OwnerAccess"))
            .OwnerReviews,
        }),
      },
      {
        path: "permissions",
        lazy: async () => {
          const { Directory } =
            await import("../pages/DashBoard/AdminDashboard");
          return { Component: () => <Directory access /> };
        },
      },
      { path: "visits", element: <Visits embedded teamOnly /> },
      {
        path: "members",
        lazy: async () => ({
          Component: (await import("../pages/DashBoard/AdminDashboard"))
            .Directory,
        }),
      },
      {
        path: "payments",
        lazy: async () => {
          const { Directory } =
            await import("../pages/DashBoard/AdminDashboard");
          return { Component: () => <Directory payments /> };
        },
      },
      {
        path: "inquiries",
        lazy: async () => {
          const { Requests } = await import("../pages/OwnerRequest");
          return {
            Component: () => (
              <>
                <p className="mb-4 text-sm text-brand-muted">
                  Contact the applicant before marking an inquiry reviewed. This
                  does not publish an apartment.
                </p>
                <Requests team />
              </>
            ),
          };
        },
      },
      {
        path: "announcements",
        element: <MakeAnnouncement />,
      },
      {
        path: "requests",
        element: <AgreementRequests />,
      },
      {
        path: "coupons",
        element: <ManageCoupon />,
      },
    ],
  },
]);

export default router;
