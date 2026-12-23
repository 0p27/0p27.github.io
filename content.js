// Everything written on the site lives here. Edit this file and nothing else to add work.
//
// A piece of work looks like one of these:
//   { title: 'Fire slash', note: 'Sword ability, 2 days', video: 'media/fire-slash.mp4' }
//   { title: 'Shop menu',  note: 'For a simulator',       image: 'media/shop.jpg' }
//   { title: 'Round system', note: 'Map vote and winners', youtube: 'VIDEO_ID', code: `print("hi")` }
// The first piece in `works` hangs in the wooden frame. Tapping the frame shows all of them.
// An empty frame shows its number, 1 to 8, counted in the order below.

export const site = {
  name: 'Bandeetas Portfolio',
  // Leave anything empty ('' or []) and it stays hidden.
  discord: 'bandeetas.', // your username
  roblox: '',       // full link to your profile
  x: '',            // full link to your profile
  availability: '', // e.g. 'Open for commissions, about 10 hours a week.'
  prices: [],       // e.g. { what: 'One effect', price: '500 to 1,500 Robux' }
  games: [],        // e.g. { name: 'Game', role: 'All ability effects', link: 'https://...', icon: 'media/game.png' }
};

export const categories = [
  { id: 'vfx', title: 'VFX', frames: [
    { name: 'Cartoon', works: [] }, // 1
    { name: 'Realism', works: [] }, // 2
  ] },
  { id: 'scripting', title: 'Scripting', frames: [
    { name: 'Gameplay', works: [] }, // 3
    { name: 'Combat', works: [] },   // 4
  ] },
  { id: 'animation', title: 'Animation', frames: [
    { name: 'Movement', works: [] }, // 5
    { name: 'Combat', works: [] },   // 6
  ] },
  { id: 'ui', title: 'UI', frames: [
    { name: 'Menus', works: [] }, // 7
    { name: 'HUD', works: [] },   // 8
  ] },
];
