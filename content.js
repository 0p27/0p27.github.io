// Everything written on the site lives here. Edit this file and nothing else to add work.
//
// A piece of work looks like one of these:
//   { title: 'Shop menu',  note: 'For a simulator.', image: 'media/shop.jpg' }
//   { title: 'Fire slash', note: 'Sword ability.',   image: 'media/fire.jpg', video: 'media/fire.mp4', loop: 'media/fire-loop.mp4' }
//   { title: 'Round system', note: 'Map vote.',      youtube: 'VIDEO_ID', code: `print("hi")` }
// image is what the wooden frame shows, loop is a short clip that plays in it, video is the full one.
// after: ['@name', 'https://...'] credits the artist whose reference was followed.
// The first piece in `works` hangs in the frame. Tapping the frame shows all of them.
// A frame without work shows its number. `under` is an optional small line below its name.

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

const clip = (file) => ({ image: `media/${file}.jpg`, loop: `media/${file}-loop.mp4`, video: `media/${file}.mp4` });

export const categories = [
  { id: 'vfx', title: 'VFX', frames: [ // one frame per project
    { name: 'Frost Surge', works: [{ title: 'Frost Surge.', ...clip('frost-surge'), after: ['Zxqm', 'https://x.com/LeeUc60976/status/2127016482945278247'],
      note: 'An energy beam with a hand-linked charge, black ink tips, lightning and wind that pushes back past the caster.' }] },
    { name: 'Pink Orb Dome', works: [{ title: 'Pink Orb Dome.', ...clip('pink-orb-dome'), after: ['@ord1nar7', 'https://x.com/ord1nar7/status/2130957346105164181'],
      note: 'A core charges in the hand, bursts into orbs, then lands as a flashing dome.' }] },
    { name: 'Green Slash Combo', works: [{ title: 'Green Slash Combo.', ...clip('green-slash'), after: ['@TerKungTH_FR', 'https://x.com/TerKungTH_FR/status/2130964446009061485'],
      note: 'Four thick 3D blades that break up into leaves.' }] },
    { name: 'Five-Colour Explosion', works: [{ title: 'Five-Colour Explosion.', ...clip('five-colour-explosion'), after: ['@lucivfx', 'https://x.com/lucivfx/status/2093785066845479114'],
      note: 'One stylised explosion in fire, ice, pink, crimson and lavender.' }] },
    { name: 'Cartoon Gun', works: [{ title: 'Cartoon Gun.', ...clip('cartoon-gun'),
      note: '25 toy guns, each with its own projectile, trail and burst. Shown in slow motion.' }] },
  ] },
  { id: 'scripting', title: 'Scripting', frames: [
    { name: 'Gameplay', number: 3, works: [] },
    { name: 'Combat', number: 4, works: [] },
  ] },
  { id: 'animation', title: 'Animation', frames: [
    { name: 'Movement', under: 'One shot', number: 5, works: [{ title: 'Dance.', ...clip('dance'),
      note: 'One shot. An R6 dance matched to a reference video. The reference is on the left, the Roblox animation on the right.' }] },
    { name: 'Combat', number: 6, works: [] },
  ] },
  { id: 'ui', title: 'UI', frames: [
    { name: 'Menus', number: 7, works: [] },
    { name: 'HUD', number: 8, works: [] },
  ] },
];
