"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useRef,
  useState,
} from "react";
import {
  fetchProjects,
  setUserAccessToken,
  syncGoogleUser,
} from "@/lib/api";
import { getSupabaseBrowserClient } from "@/lib/supabase";
import { PlatformUser, Project } from "@/lib/types";

interface PortalContextValue {
  projects: Project[];
  selectedProjectId: string;
  setSelectedProjectId: (id: string) => void;
  loadingProjects: boolean;
  projectsError: string | null;
  refreshProjects: () => Promise<void>;
  addProjectLocally: (project: Project) => void;
  removeProjectLocally: (projectId: string) => void;
  soundEnabled: boolean;
  setSoundEnabled: (enabled: boolean) => void;
  currentUser: PlatformUser | null;
  loadingAuth: boolean;
  signOut: () => Promise<void>;
}

const PortalContext = createContext<PortalContextValue | undefined>(undefined);

export function PortalProvider({ children }: { children: React.ReactNode }) {
  const [projects, setProjects] = useState<Project[]>([]);
  const [selectedProjectId, setSelectedProjectId] = useState<string>("");
  const [loadingProjects, setLoadingProjects] = useState<boolean>(true);
  const [projectsError, setProjectsError] = useState<string | null>(null);
  const [soundEnabled, setSoundEnabled] = useState<boolean>(true);
  const [currentUser, setCurrentUser] = useState<PlatformUser | null>(null);
  const [loadingAuth, setLoadingAuth] = useState<boolean>(true);
  const lastSyncedTokenRef = useRef<string | null>(null);

  const refreshProjects = useCallback(async () => {
    try {
      const list = await fetchProjects();
      setProjects(list);
      setProjectsError(null);
      if (list.length > 0) {
        setSelectedProjectId((prev) =>
          prev && list.some((p) => p.id === prev) ? prev : list[0].id
        );
      } else {
        setSelectedProjectId("");
      }
    } catch (err) {
      setProjectsError(
        err instanceof Error ? err.message : "Không thể tải danh sách dự án"
      );
    } finally {
      setLoadingProjects(false);
    }
  }, []);

  useEffect(() => {
    const supabase = getSupabaseBrowserClient();
    if (!supabase) {
      setLoadingAuth(false);
      refreshProjects();
      return;
    }

    // Restore cached user profile immediately to avoid blocking UI on reload
    try {
      const cached = localStorage.getItem("witgate_user_profile");
      if (cached) {
        const parsed = JSON.parse(cached) as PlatformUser;
        if (parsed && parsed.email) {
          setCurrentUser(parsed);
          setLoadingAuth(false);
        }
      }
    } catch {
      // Ignore storage errors
    }

    let mounted = true;
    const syncSession = async (
      accessToken: string | null,
      sbUser?: {
        id: string;
        email?: string;
        user_metadata?: Record<string, unknown>;
      } | null
    ) => {
      setUserAccessToken(accessToken);
      if (!accessToken) {
        lastSyncedTokenRef.current = null;
        try {
          localStorage.removeItem("witgate_user_profile");
        } catch {
          // Ignore
        }
        if (mounted) {
          setCurrentUser(null);
          setLoadingAuth(false);
        }
        return;
      }

      // Immediately unblock UI with Supabase session user info if available
      if (sbUser && sbUser.email && mounted) {
        setCurrentUser((prev) => {
          if (prev && prev.email === sbUser.email) return prev;
          return {
            id: sbUser.id,
            auth_user_id: sbUser.id,
            email: sbUser.email || "",
            full_name:
              (sbUser.user_metadata?.full_name as string | undefined) ||
              (sbUser.user_metadata?.name as string | undefined) ||
              null,
            avatar_url:
              (sbUser.user_metadata?.avatar_url as string | undefined) ||
              (sbUser.user_metadata?.picture as string | undefined) ||
              null,
            role: "user",
            is_suspended: false,
            created_at: new Date().toISOString(),
          };
        });
        setLoadingAuth(false);
      }

      if (lastSyncedTokenRef.current === accessToken) {
        if (mounted) setLoadingAuth(false);
        return;
      }
      lastSyncedTokenRef.current = accessToken;

      try {
        const res = await syncGoogleUser(accessToken);
        if (mounted) {
          setCurrentUser(res.user);
          try {
            localStorage.setItem(
              "witgate_user_profile",
              JSON.stringify(res.user)
            );
          } catch {
            // Ignore
          }
          await refreshProjects();
        }
      } catch (err) {
        const msg = err instanceof Error ? err.message : String(err);
        const isAuthRejected =
          msg.includes("401") ||
          msg.includes("403") ||
          msg.toLowerCase().includes("khóa") ||
          msg.toLowerCase().includes("suspended");
        if (isAuthRejected) {
          lastSyncedTokenRef.current = null;
          try {
            localStorage.removeItem("witgate_user_profile");
          } catch {
            // Ignore
          }
          if (mounted) {
            setUserAccessToken(null);
            setCurrentUser(null);
          }
        } else {
          // Transient backend error: keep user logged in and still attempt loading projects
          refreshProjects();
        }
      } finally {
        if (mounted) setLoadingAuth(false);
      }
    };

    supabase.auth.getSession().then(({ data }) => {
      syncSession(
        data.session?.access_token || null,
        data.session?.user || null
      );
    });

    const { data: sub } = supabase.auth.onAuthStateChange((event, session) => {
      if (event === "SIGNED_OUT") {
        syncSession(null, null);
        return;
      }
      if (session?.access_token) {
        syncSession(session.access_token, session.user || null);
      }
    });

    return () => {
      mounted = false;
      sub.subscription.unsubscribe();
    };
  }, [refreshProjects]);

  const signOut = useCallback(async () => {
    lastSyncedTokenRef.current = null;
    try {
      localStorage.removeItem("witgate_user_profile");
    } catch {
      // Ignore
    }
    const supabase = getSupabaseBrowserClient();
    if (supabase) {
      await supabase.auth.signOut();
    }
    setUserAccessToken(null);
    setCurrentUser(null);
    setProjects([]);
    setSelectedProjectId("");
  }, []);

  const addProjectLocally = useCallback((project: Project) => {
    setProjects((prev) => [project, ...prev]);
    setSelectedProjectId(project.id);
  }, []);

  const removeProjectLocally = useCallback((projectId: string) => {
    setProjects((prev) => {
      const next = prev.filter((p) => p.id !== projectId);
      setSelectedProjectId((curr) =>
        curr === projectId ? next[0]?.id || "" : curr
      );
      return next;
    });
  }, []);

  return (
    <PortalContext.Provider
      value={{
        projects,
        selectedProjectId,
        setSelectedProjectId,
        loadingProjects,
        projectsError,
        refreshProjects,
        addProjectLocally,
        removeProjectLocally,
        soundEnabled,
        setSoundEnabled,
        currentUser,
        loadingAuth,
        signOut,
      }}
    >
      {children}
    </PortalContext.Provider>
  );
}

export function usePortal() {
  const ctx = useContext(PortalContext);
  if (!ctx) {
    throw new Error("usePortal must be used within a PortalProvider");
  }
  return ctx;
}
