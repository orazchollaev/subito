export interface Stack {
  title: string
  /** The folder in the Subito repository that becomes the template. */
  playground: string
  /** Their versions come from the package.json of Subito. */
  dependencies: string[]
  devDependencies: string[]
}

export const stacks: Record<string, Stack> = {
  vanilla: { title: 'Vanilla', playground: 'playground-vanilla', dependencies: [], devDependencies: [] },
  react: {
    title: 'React',
    playground: 'playground-react',
    dependencies: ['react', 'react-dom'],
    devDependencies: ['@types/react', '@types/react-dom'],
  },
  preact: { title: 'Preact', playground: 'playground', dependencies: ['preact'], devDependencies: [] },
  vue: { title: 'Vue', playground: 'playground-vue', dependencies: ['vue'], devDependencies: [] },
  svelte: { title: 'Svelte', playground: 'playground-svelte', dependencies: ['svelte'], devDependencies: [] },
}
