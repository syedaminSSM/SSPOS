"use client";

import { create } from "zustand";
import type { AppRole } from "@/lib/roles";

export type AppUser = {
  id: string;
  name: string;
  email: string;
  role: AppRole;
};

type UserStore = {
  user: AppUser | null;
  setUser: (user: AppUser | null) => void;
};

export const useUserStore = create<UserStore>((set) => ({
  user: null,
  setUser: (user) => set({ user }),
}));
