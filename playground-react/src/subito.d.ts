declare module '*.css'

interface ImportMeta {
  hot?: { accept(onUpdate?: (module: any) => void): void }
}
