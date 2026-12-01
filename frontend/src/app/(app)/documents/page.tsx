"use client";

import React, { useCallback, useEffect, useState } from "react";
import { Download, FileText, Folder, Search, Trash2, Upload } from "lucide-react";
import { apiFetch, downloadDocumentFile } from "@/lib/api";
import { DocumentItem, Project } from "@/lib/types";
import { EmptyState, GlassCard, Modal, formatRelativeDate } from "@/components/ui/GlassCard";

function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

export default function DocumentsPage() {
  const [documents, setDocuments] = useState<DocumentItem[]>([]);
  const [recentFiles, setRecentFiles] = useState<DocumentItem[]>([]);
  const [projects, setProjects] = useState<Project[]>([]);
  const [loading, setLoading] = useState(true);

  const [projectFilter, setProjectFilter] = useState("");
  const [search, setSearch] = useState("");
  const [uploadOpen, setUploadOpen] = useState(false);

  const [file, setFile] = useState<File | null>(null);
  const [title, setTitle] = useState("");
  const [projectId, setProjectId] = useState("");
  const [folder, setFolder] = useState("Specs");
  const [summary, setSummary] = useState("");
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const loadDocs = useCallback(async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams();
      if (projectFilter) params.set("project_id", projectFilter);
      if (search.trim()) params.set("q", search.trim());
      const [docRes, projRes] = await Promise.all([
        apiFetch<{ documents: DocumentItem[]; recent_files: DocumentItem[] }>(
          `/documents?${params.toString()}`
        ),
        apiFetch<Project[]>("/projects"),
      ]);
      setDocuments(docRes.documents);
      setRecentFiles(docRes.recent_files);
      setProjects(projRes);
    } finally {
      setLoading(false);
    }
  }, [projectFilter, search]);

  useEffect(() => {
    loadDocs();
  }, [loadDocs]);

  const handleUpload = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!file) {
      setError("Please select a file to upload.");
      return;
    }
    setUploading(true);
    setError(null);
    try {
      const fd = new FormData();
      fd.append("file", file);
      if (title.trim()) fd.append("title", title.trim());
      if (projectId) fd.append("project_id", projectId);
      fd.append("folder", folder.trim() || "General");
      if (summary.trim()) fd.append("summary", summary.trim());

      await apiFetch("/documents/upload", {
        method: "POST",
        body: fd,
      });
      setUploadOpen(false);
      setFile(null);
      setTitle("");
      setSummary("");
      await loadDocs();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Upload failed");
    } finally {
      setUploading(false);
    }
  };

  const handleDelete = async (doc: DocumentItem) => {
    if (!confirm(`Delete document "${doc.title}"?`)) return;
    await apiFetch(`/documents/${doc.id}`, { method: "DELETE" });
    await loadDocs();
  };

  return (
    <div className="space-y-6 animate-fade-in">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-white">
            Document Center
          </h1>
          <p className="text-sm text-slate-500 dark:text-slate-400">
            Upload specs, organize files by project folders, and search across workspace knowledge
          </p>
        </div>
        <button
          onClick={() => setUploadOpen(true)}
          className="inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-brand-600 to-sky-500 px-4 py-2.5 text-sm font-semibold text-white shadow-md hover:opacity-95"
        >
          <Upload className="h-4 w-4" />
          Upload Document
        </button>
      </div>

      {/* Recent Files */}
      {recentFiles.length > 0 && (
        <div>
          <h2 className="mb-3 text-xs font-bold uppercase tracking-wider text-slate-400">
            Recent Files
          </h2>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {recentFiles.map((doc) => (
              <GlassCard key={doc.id} className="p-4">
                <div className="flex items-start justify-between gap-2">
                  <div className="rounded-xl bg-brand-500/15 p-2 text-brand-500">
                    <FileText className="h-4 w-4" />
                  </div>
                  <button
                    onClick={() => downloadDocumentFile(doc.id, doc.file_name)}
                    title="Download file"
                    className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-200/60 hover:text-brand-500 dark:hover:bg-slate-800"
                  >
                    <Download className="h-4 w-4" />
                  </button>
                </div>
                <p className="mt-3 truncate text-sm font-semibold text-slate-900 dark:text-white">
                  {doc.title}
                </p>
                <p className="mt-1 truncate text-xs text-slate-400">
                  {doc.folder} · {formatBytes(doc.file_size)}
                </p>
              </GlassCard>
            ))}
          </div>
        </div>
      )}

      {/* Search & Project Filter */}
      <GlassCard className="flex flex-col gap-3 p-4 sm:flex-row sm:items-center sm:justify-between">
        <select
          value={projectFilter}
          onChange={(e) => setProjectFilter(e.target.value)}
          className="rounded-xl border border-slate-200 bg-white/80 px-3 py-2 text-xs font-medium outline-none dark:border-slate-700 dark:bg-slate-900/80"
        >
          <option value="">All Projects</option>
          {projects.map((p) => (
            <option key={p.id} value={p.id}>
              {p.key} — {p.name}
            </option>
          ))}
        </select>

        <div className="relative w-full sm:w-72">
          <Search className="absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
          <input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search documents by title, folder..."
            className="w-full rounded-xl border border-slate-200 bg-white/80 py-1.5 pl-9 pr-3 text-sm outline-none focus:border-brand-500 dark:border-slate-700 dark:bg-slate-900/80"
          />
        </div>
      </GlassCard>

      {/* Documents Table */}
      {loading ? (
        <div className="h-48 animate-pulse rounded-2xl bg-slate-200/60 dark:bg-slate-800/60" />
      ) : documents.length === 0 ? (
        <EmptyState
          icon={<FileText className="h-6 w-6" />}
          title="No documents found"
          description="Upload specifications, meeting exports, or design assets to organize them here."
          action={
            <button
              onClick={() => setUploadOpen(true)}
              className="rounded-xl bg-brand-600 px-4 py-2 text-xs font-semibold text-white"
            >
              Upload First File
            </button>
          }
        />
      ) : (
        <GlassCard className="overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-slate-200/70 bg-slate-50/70 text-xs uppercase text-slate-500 dark:border-slate-800 dark:bg-slate-900/60">
                <tr>
                  <th className="px-4 py-3">Document</th>
                  <th className="px-4 py-3">Project</th>
                  <th className="px-4 py-3">Folder</th>
                  <th className="px-4 py-3">Size</th>
                  <th className="px-4 py-3">Uploaded By</th>
                  <th className="px-4 py-3">Date</th>
                  <th className="px-4 py-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200/60 dark:divide-slate-800">
                {documents.map((doc) => (
                  <tr key={doc.id} className="hover:bg-slate-100/60 dark:hover:bg-slate-800/40">
                    <td className="px-4 py-3">
                      <p className="font-medium text-slate-900 dark:text-white">{doc.title}</p>
                      <p className="text-xs text-slate-400">{doc.file_name}</p>
                    </td>
                    <td className="px-4 py-3 text-xs text-slate-500">
                      {doc.project_name || "Workspace"}
                    </td>
                    <td className="px-4 py-3">
                      <span className="inline-flex items-center gap-1 rounded-lg bg-slate-200/70 px-2 py-0.5 text-xs dark:bg-slate-800">
                        <Folder className="h-3 w-3 text-brand-500" />
                        {doc.folder}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-xs text-slate-400">
                      {formatBytes(doc.file_size)}
                    </td>
                    <td className="px-4 py-3 text-xs text-slate-500">
                      {doc.uploader_name || "Member"}
                    </td>
                    <td className="px-4 py-3 text-xs text-slate-400">
                      {formatRelativeDate(doc.created_at)}
                    </td>
                    <td className="px-4 py-3 text-right">
                      <div className="inline-flex items-center gap-1">
                        <button
                          onClick={() => downloadDocumentFile(doc.id, doc.file_name)}
                          className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-200/60 hover:text-brand-500 dark:hover:bg-slate-800"
                        >
                          <Download className="h-4 w-4" />
                        </button>
                        <button
                          onClick={() => handleDelete(doc)}
                          className="rounded-lg p-1.5 text-slate-400 hover:bg-rose-500/10 hover:text-rose-500"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </GlassCard>
      )}

      {/* Upload Modal */}
      <Modal
        open={uploadOpen}
        onClose={() => setUploadOpen(false)}
        title="Upload Document"
        subtitle="Attach files to a project folder for instant team access"
      >
        <form onSubmit={handleUpload} className="space-y-4">
          <div>
            <label className="mb-1 block text-xs font-medium text-slate-600 dark:text-slate-300">
              Select File *
            </label>
            <input
              type="file"
              required
              onChange={(e) => setFile(e.target.files?.[0] || null)}
              className="w-full rounded-xl border border-dashed border-slate-300 bg-white/70 p-3 text-xs dark:border-slate-700 dark:bg-slate-900/70"
            />
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div>
              <label className="mb-1 block text-xs font-medium text-slate-600 dark:text-slate-300">
                Document Title
              </label>
              <input
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="Optional display title"
                className="w-full rounded-xl border border-slate-200 bg-white/80 px-3 py-2 text-sm outline-none dark:border-slate-700 dark:bg-slate-900/80"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium text-slate-600 dark:text-slate-300">
                Folder
              </label>
              <input
                value={folder}
                onChange={(e) => setFolder(e.target.value)}
                placeholder="Specs, Design, Meeting Notes"
                className="w-full rounded-xl border border-slate-200 bg-white/80 px-3 py-2 text-sm outline-none dark:border-slate-700 dark:bg-slate-900/80"
              />
            </div>
          </div>

          <div>
            <label className="mb-1 block text-xs font-medium text-slate-600 dark:text-slate-300">
              Project
            </label>
            <select
              value={projectId}
              onChange={(e) => setProjectId(e.target.value)}
              className="w-full rounded-xl border border-slate-200 bg-white/80 px-3 py-2 text-sm outline-none dark:border-slate-700 dark:bg-slate-900/80"
            >
              <option value="">General Workspace</option>
              {projects.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.key} — {p.name}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="mb-1 block text-xs font-medium text-slate-600 dark:text-slate-300">
              Summary
            </label>
            <textarea
              rows={2}
              value={summary}
              onChange={(e) => setSummary(e.target.value)}
              placeholder="Brief notes about this document..."
              className="w-full rounded-xl border border-slate-200 bg-white/80 p-3 text-sm outline-none dark:border-slate-700 dark:bg-slate-900/80"
            />
          </div>

          {error && (
            <div className="rounded-xl border border-rose-500/30 bg-rose-500/10 p-2.5 text-xs text-rose-500">
              {error}
            </div>
          )}

          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={() => setUploadOpen(false)}
              className="rounded-xl px-4 py-2 text-xs font-semibold text-slate-500"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={uploading}
              className="rounded-xl bg-brand-600 px-5 py-2 text-xs font-semibold text-white shadow hover:bg-brand-500 disabled:opacity-50"
            >
              {uploading ? "Uploading..." : "Upload File"}
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
