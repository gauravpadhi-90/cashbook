// Marks a field that gets the server's time when saved (Firebase), or the phone's time in trial mode.
export const NOW = Object.freeze({ __now: true });

// Removes a field (used inside merges of nested maps).
export const DEL = Object.freeze({ __del: true });
