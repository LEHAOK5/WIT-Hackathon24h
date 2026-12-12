"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useState,
} from "react";
import { fetchProjects } from "@/lib/api";
import { Project } from "@/lib/types";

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
}

const PortalContext = createContext<PortalContextValue | undefined>(undefined);

export function PortalProvider({ children }: { children: React.ReactNode }) {
  const [projects, setProjects] = useState<Project[]>([]);
  const [selectedProjectId, setSelectedProjectId] = useState<string>("");
  const [loadingProjects, setLoadingProjects] = useState<boolean>(true);
  const [projectsError, setProjectsError] = useState<string | null>(null);
  const [soundEnabled, setSoundEnabled] = useState<boolean>(true);

  const refreshProjects = useCallback(async () => {
    try {
      const list = await fetchProjects();
      setProjects(list);
      setProjectsError(null);
      if (list.length > 0) {
        setSelectedProjectId((prev) =>
          prev && list.some((p) => p.id === prev) ? prev : list[0].id
        );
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
    refreshProjects();
  }, [refreshProjects]);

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
