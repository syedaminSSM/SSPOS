"use client";

import { usePathname } from "next/navigation";
import MobileBottomNav from "@/components/BottomNav";
import Navbar from "@/components/Navbar";

export default function AppChrome() {
  const pathname = usePathname();
  const isStandalonePage = ["/login", "/register", "/unauthorized"].includes(
    pathname,
  );

  if (isStandalonePage) {
    return null;
  }

  return (
    <>
      <Navbar />
      <MobileBottomNav />
    </>
  );
}
