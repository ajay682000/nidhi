// Shared by the server layout and the client theme store. No "use client" here:
// a server component must import the script text itself, not a client reference.

export type Theme = "modern" | "minimal";
export const THEME_KEY = "nidhi-theme";
export const DEFAULT_THEME: Theme = "modern";

/** Runs in <head> before first paint. Keep it tiny and dependency-free. */
export const THEME_SCRIPT = `(function(){try{var t=localStorage.getItem("${THEME_KEY}");if(t==="minimal"||t==="modern")document.documentElement.setAttribute("data-theme",t)}catch(e){}})()`;
