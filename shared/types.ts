export type SourceFile = {
  path: string;
  content: string;
  language: string;
  lines: number;
  bytes: number;
};
export type SymbolInfo = { name: string; kind: string; line: number };
export type SourceRef = {
  id: string;
  path: string;
  start: number;
  end: number;
  excerpt: string;
  score: number;
};
export type FileInfo = SourceFile & {
  symbols: SymbolInfo[];
  imports: string[];
  purpose: string;
};
export type Link = { from: string; to: string };
export type Repo = {
  id: string;
  name: string;
  createdAt: string;
  files: FileInfo[];
  links: Link[];
  languages: { name: string; lines: number; files: number }[];
  dependencies: { name: string; version: string; dev: boolean }[];
  scripts: Record<string, string>;
  entries: string[];
  skipped: { path: string; reason: string }[];
  totalLines: number;
  fingerprint: string;
};
export type Answer = {
  mode: "search" | "ai";
  answer: string;
  sources: SourceRef[];
  uncertain: boolean;
  model?: string;
  usage?: { input: number; output: number };
};
export type Health = {
  aiConfigured: boolean;
  requiresAccess: boolean;
  model: string | null;
  limits: { files: number; zipMB: number; ttlMinutes: number };
};
