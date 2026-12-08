export function asMarkdownPath(filePath: string): string {
  return filePath.replace(/\.mq\.md$/i, '.md');
}
