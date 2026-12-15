export function readSession(key: string) {
  try {
    return sessionStorage.getItem(key) ?? "";
  } catch {
    return "";
  }
}
export function writeSession(key: string, value: string) {
  try {
    if (value) sessionStorage.setItem(key, value);
    else sessionStorage.removeItem(key);
  } catch {
    /* The workspace can still be used without browser persistence. */
  }
}
export async function api<T>(path: string, options: RequestInit = {}) {
  const headers = new Headers(options.headers);
  const token = readSession("repoguide.access");
  if (token) headers.set("x-workspace-key", token);
  const response = await fetch(path, {
    ...options,
    headers,
    signal: options.signal ?? AbortSignal.timeout(45000),
  });
  if (!response.ok) {
    const data = await response
      .json()
      .catch(() => ({ error: "Không kết nối được backend." }));
    throw new Error(data.error ?? `HTTP ${response.status}`);
  }
  if (response.status === 204) return undefined as T;
  return response.json() as Promise<T>;
}
export function saveText(filename: string, text: string) {
  const url = URL.createObjectURL(
    new Blob([text], { type: "text/markdown;charset=utf-8" }),
  );
  const link = document.createElement("a");
  link.href = url;
  link.download = filename;
  link.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
