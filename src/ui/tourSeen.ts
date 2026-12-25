const KEY = "yuki-tour-seen";

export function tourSeen(): boolean {
  try {
    return localStorage.getItem(KEY) !== null;
  } catch {
    return false;
  }
}

export function markTourSeen() {
  try {
    localStorage.setItem(KEY, "1");
  } catch {
    // Storage is blocked, so the tour may open again next time.
  }
}
