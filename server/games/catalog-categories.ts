import type { GameGenre, GamePlatform, GamePublisher } from '@contracts/game'

/**
 * A Wikipedia category to filter the catalogue by. `deep` also matches its subcategories (CirrusSearch `deepcat:`),
 * for trees where the games sit in subcategories: "Sports video games" holds about 100 games directly and about 5,000
 * through its subcategories. Every entry was checked against the live catalogue (games with a video game infobox).
 */
export interface CategoryFilter {
  category: string
  deep: boolean
}

const flat = (category: string): CategoryFilter => ({ category, deep: false })
const deep = (category: string): CategoryFilter => ({ category, deep: true })

/** Platform categories hold their games directly; their subcategories are often other platforms. */
export const PLATFORM_CATEGORIES: Record<GamePlatform, CategoryFilter> = {
  windows: flat('Windows games'),
  macos: flat('macOS games'),
  linux: flat('Linux games'),
  ps5: flat('PlayStation 5 games'),
  ps4: flat('PlayStation 4 games'),
  ps3: flat('PlayStation 3 games'),
  ps2: flat('PlayStation 2 games'),
  ps1: flat('PlayStation (console) games'),
  psp: flat('PlayStation Portable games'),
  'ps-vita': flat('PlayStation Vita games'),
  'xbox-series': flat('Xbox Series X and Series S games'),
  'xbox-one': flat('Xbox One games'),
  'xbox-360': flat('Xbox 360 games'),
  xbox: flat('Xbox games'),
  'switch-2': flat('Nintendo Switch 2 games'),
  switch: flat('Nintendo Switch games'),
  'wii-u': flat('Wii U games'),
  wii: flat('Wii games'),
  '3ds': flat('Nintendo 3DS games'),
  ds: flat('Nintendo DS games'),
  gamecube: flat('GameCube games'),
  n64: flat('Nintendo 64 games'),
  snes: flat('Super Nintendo Entertainment System games'),
  nes: flat('Nintendo Entertainment System games'),
  gba: flat('Game Boy Advance games'),
  'game-boy': flat('Game Boy games'),
  genesis: flat('Sega Genesis games'),
  dreamcast: flat('Dreamcast games'),
  arcade: flat('Arcade video games'),
  ios: flat('iOS games'),
  android: flat('Android (operating system) games'),
  browser: flat('Browser games'),
  dos: flat('DOS games'),
  amiga: flat('Amiga games'),
  c64: flat('Commodore 64 games'),
  'zx-spectrum': flat('ZX Spectrum games'),
}

/** Genre categories split into subgenres, so they include their subcategories. */
export const GENRE_CATEGORIES: Record<GameGenre, CategoryFilter> = {
  'action-adventure': deep('Action-adventure games'),
  'action-rpg': deep('Action role-playing video games'),
  adventure: deep('Adventure games'),
  'battle-royale': deep('Battle royale games'),
  'beat-em-up': deep("Beat 'em ups"),
  fighting: deep('Fighting games'),
  fps: deep('First-person shooters'),
  jrpg: deep('Japanese role-playing video games'),
  metroidvania: deep('Metroidvania games'),
  mmorpg: deep('Massively multiplayer online role-playing games'),
  'open-world': deep('Open-world video games'),
  party: deep('Party video games'),
  platformer: deep('Platformers'),
  'point-and-click': deep('Point-and-click adventure games'),
  puzzle: deep('Puzzle video games'),
  racing: deep('Racing video games'),
  rhythm: deep('Rhythm games'),
  roguelike: deep('Roguelike video games'),
  rpg: deep('Role-playing video games'),
  rts: deep('Real-time strategy video games'),
  'shoot-em-up': deep("Shoot 'em ups"),
  simulation: deep('Simulation video games'),
  soulslike: deep('Soulslike video games'),
  sports: deep('Sports video games'),
  stealth: deep('Stealth video games'),
  strategy: deep('Strategy video games'),
  survival: deep('Survival video games'),
  'survival-horror': deep('Survival horror video games'),
  'tactical-rpg': deep('Tactical role-playing video games'),
  'third-person-shooter': deep('Third-person shooters'),
  'turn-based-strategy': deep('Turn-based strategy video games'),
  'visual-novel': deep('Visual novels'),
}

/**
 * Publisher categories hold the games a company published, in any region (Capcom published GTA: Vice City in Japan).
 * Their subcategories are not included: they follow studios, acquisitions and franchises, which pulled in games such
 * as Minecraft under Nintendo and Half-Life under Activision.
 */
export const PUBLISHER_CATEGORIES: Record<GamePublisher, CategoryFilter> = {
  activision: flat('Activision games'),
  annapurna: flat('Annapurna Interactive games'),
  atari: flat('Atari games'),
  'bandai-namco': flat('Bandai Namco games'),
  bethesda: flat('Bethesda Softworks games'),
  capcom: flat('Capcom games'),
  devolver: flat('Devolver Digital games'),
  ea: flat('Electronic Arts games'),
  focus: flat('Focus Entertainment games'),
  'koei-tecmo': flat('Koei Tecmo games'),
  konami: flat('Konami games'),
  microsoft: flat('Microsoft games'),
  nintendo: flat('Nintendo games'),
  paradox: flat('Paradox Interactive games'),
  sega: flat('Sega video games'),
  sony: flat('Sony Interactive Entertainment games'),
  'square-enix': flat('Square Enix games'),
  'take-two': flat('Take-Two Interactive games'),
  team17: flat('Team17 games'),
  thq: flat('THQ games'),
  ubisoft: flat('Ubisoft games'),
}
