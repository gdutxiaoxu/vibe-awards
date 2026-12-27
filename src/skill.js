import { mkdir, cp } from 'node:fs/promises'
import { join } from 'node:path'
import { homedir } from 'node:os'
import { fileURLToPath } from 'node:url'
export async function installSkill(agent, home = homedir()) {
  const folders = {
    codex: '.agents',
    claude: '.claude',
    cursor: '.cursor',
    workbuddy: '.workbuddy',
    antigravity: '.gemini/config',
  }
  if (!Object.hasOwn(folders, agent))
    throw new Error('Choose one skill target: codex, claude, workbuddy, cursor, antigravity')
  const parent = join(home, folders[agent], 'skills')
  const dest = join(parent, 'vibe-awards')
  await mkdir(parent, { recursive: true })
  await mkdir(dest)
  await cp(fileURLToPath(new URL('../skills/vibe-awards/', import.meta.url)), dest, {
    recursive: true,
    force: false,
    errorOnExist: true,
  })
  return dest
}
