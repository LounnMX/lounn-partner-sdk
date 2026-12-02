// Vite inlines `?raw` imports as strings (used by the README tests).
declare module '*.md?raw' {
  const content: string;
  export default content;
}
