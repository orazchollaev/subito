declare module '*.css'
declare module '*.svg' {
  const url: string
  export default url
}

interface ImportMeta {
  hot?: { accept(onUpdate?: (module: any) => void): void; dispose(cleanup: () => void): void }
}
