import { create } from "zustand";

export interface UploadTask {
  id: string;
  name: string;
  size: number;
  progress: number;
  speed: string;
  status: "pending" | "uploading" | "completed" | "error";
}

export interface DownloadTask {
  id: string;
  name: string;
  size: number;
  progress: number;
  speed: string;
  status: "pending" | "downloading" | "completed" | "error";
}

interface TaskState {
  uploads: UploadTask[];
  downloads: DownloadTask[];
  addUpload: (task: UploadTask) => void;
  addDownload: (task: DownloadTask) => void;
  removeUpload: (id: string) => void;
  removeDownload: (id: string) => void;
  updateUpload: (id: string, updates: Partial<UploadTask>) => void;
  updateDownload: (id: string, updates: Partial<DownloadTask>) => void;
  clearUploads: () => void;
  clearDownloads: () => void;
}

export const useTaskStore = create<TaskState>((set) => ({
  uploads: [],
  downloads: [],

  addUpload: (task) =>
    set((state) => ({ uploads: [...state.uploads, task] })),

  addDownload: (task) =>
    set((state) => ({ downloads: [...state.downloads, task] })),

  removeUpload: (id) =>
    set((state) => ({ uploads: state.uploads.filter((t) => t.id !== id) })),

  removeDownload: (id) =>
    set((state) => ({
      downloads: state.downloads.filter((t) => t.id !== id),
    })),

  updateUpload: (id, updates) =>
    set((state) => ({
      uploads: state.uploads.map((t) =>
        t.id === id ? { ...t, ...updates } : t
      ),
    })),

  updateDownload: (id, updates) =>
    set((state) => ({
      downloads: state.downloads.map((t) =>
        t.id === id ? { ...t, ...updates } : t
      ),
    })),

  clearUploads: () => set({ uploads: [] }),
  clearDownloads: () => set({ downloads: [] }),
}));

