'use client';

import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import {
  AppModule,
  type AuthUser,
  hasPermission as checkRolePermission,
  type Permission,
  SystemRole,
  type TeamMemberDto,
} from '@/contracts';

interface AuthState {
  user: AuthUser | null;
  profile: TeamMemberDto | null;
  accessToken: string | null;
  refreshToken: string | null;
  allowedModules: AppModule[] | null;
  apiPermissions: Permission[] | null;
  setAuth: (user: AuthUser, accessToken: string, refreshToken: string) => void;
  setTokens: (accessToken: string, refreshToken: string) => void;
  setProfile: (profile: TeamMemberDto | null) => void;
  setAllowedModules: (allowedModules: AppModule[] | null) => void;
  setApiPermissions: (apiPermissions: Permission[] | null) => void;
  clearAuth: () => void;
  hasPermission: (permission: Permission) => boolean;
  hasModuleAccess: (moduleKey: AppModule) => boolean;
}

export const useAuthStore = create<AuthState>()(
  persist(
    (set, get) => ({
      user: null,
      profile: null,
      accessToken: null,
      refreshToken: null,
      allowedModules: null,
      apiPermissions: null,
      setAuth: (user, accessToken, refreshToken) => set({ user, accessToken, refreshToken }),
      setTokens: (accessToken, refreshToken) => set({ accessToken, refreshToken }),
      setProfile: (profile) => set({ profile }),
      setAllowedModules: (allowedModules) => set({ allowedModules }),
      setApiPermissions: (apiPermissions) => set({ apiPermissions }),
      clearAuth: () =>
        set({
          user: null,
          profile: null,
          accessToken: null,
          refreshToken: null,
          allowedModules: null,
          apiPermissions: null,
        }),
      hasPermission: (permission) => {
        const user = get().user;
        if (!user) return false;
        const apiPerms = get().apiPermissions;
        return checkRolePermission(user.systemRole, permission, apiPerms ?? undefined);
      },
      hasModuleAccess: (moduleKey) => {
        const user = get().user;
        if (!user) return false;
        if (user.systemRole === SystemRole.SUPER_ADMIN) return true;

        const allowed = get().allowedModules;
        if (!allowed) {
          if (moduleKey === AppModule.ROLE_ASSIGN) return false;
          return true;
        }
        return allowed.includes(moduleKey);
      },
    }),
    {
      name: 'mmt-auth-storage',
    },
  ),
);
