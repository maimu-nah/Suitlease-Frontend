import ScrollManager from "../Components/ScrollManager";
import { Outlet, type ReactNode } from "react-router";

interface RootLayoutProps {
  children: ReactNode;
}

const RootLayout = ({ children }: RootLayoutProps) => {
  return (
    <ScrollManager>
      {children}
    </ScrollManager>
  );
};

export default RootLayout;