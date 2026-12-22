// Everything written on the site lives here. Edit this file and nothing else to add work.
//
// A piece of work looks like one of these:
//   { title: 'Fire slash', note: 'Sword ability, 2 days', youtube: 'VIDEO_ID' }
//   { title: 'Sky lobby',  note: 'Lobby for 30 players',  image: 'media/sky-lobby.jpg' }
//   { title: 'Run cycle',  note: 'R6, looping',           video: 'media/run.mp4' }
//   { title: 'Round system', note: 'Map vote and winners', youtube: 'VIDEO_ID', code: `print("hi")` }
// A chapter shows at least three slots; the ones without work say "Coming soon".

export const site = {
  name: '0p27',
  line: 'I make builds, effects, systems, models and animations for Roblox. Open a book to see the work.',
  // Leave anything empty ('' or []) and it stays hidden.
  discord: '',      // your username
  roblox: '',       // full link to your profile
  x: '',            // full link to your profile
  availability: '', // e.g. 'Open for commissions, about 10 hours a week.'
  prices: [],       // e.g. { what: 'One effect', price: '500 to 1,500 Robux' }
  games: [],        // e.g. { name: 'Game', role: 'All ability effects', link: 'https://...', icon: 'media/game.png' }
};

export const books = [
  {
    id: 'building', title: 'Building', leather: '#6e3a20',
    line: 'Places made in Roblox Studio, from a single room to a full map.',
    chapters: [
      { name: 'Maps', about: 'Full play spaces, laid out so players always know where to go.', works: [] },
      { name: 'Lobbies', about: 'The first thing a player sees when they join.', works: [] },
      { name: 'Realistic', about: 'Real materials, real scale and lighting to match.', works: [] },
      { name: 'Low poly', about: 'Simple shapes and flat colour that run well on phones.', works: [] },
    ],
  },
  {
    id: 'vfx', title: 'VFX', leather: '#651319',
    line: 'Effects made from particles, beams, trails and meshes.',
    chapters: [
      { name: 'Cartoon', about: 'Bold shapes, hard edges and bright colour.', works: [] },
      { name: 'Realism', about: 'Smoke, fire and light that belong in the scene.', works: [] },
      { name: 'Abilities', about: 'Slashes, impacts, projectiles and charge-ups.', works: [] },
      { name: 'Ambient', about: 'Rain, fog, embers and everything in the background.', works: [] },
    ],
  },
  {
    id: 'scripting', title: 'Scripting', leather: '#27365a',
    line: 'Game systems written in Luau, shown running in game.',
    chapters: [
      { name: 'Gameplay', about: 'Rounds, quests, shops and the rules that hold a game together.', works: [] },
      { name: 'Combat', about: 'Hits, combos and cooldowns.', works: [] },
      { name: 'Interface', about: 'Menus and HUDs that respond.', works: [] },
      { name: 'Saving', about: 'Progress that is still there when a player comes back.', works: [] },
    ],
  },
  {
    id: 'modelling', title: 'Modelling', leather: '#39452a',
    line: 'Models made to be used in game, not only to be looked at.',
    chapters: [
      { name: 'Weapons', about: 'Swords, guns and tools.', works: [] },
      { name: 'Vehicles', about: 'Cars, boats and anything else that moves.', works: [] },
      { name: 'Props', about: 'The small things that fill a world.', works: [] },
      { name: 'Characters', about: 'People, creatures and what they wear.', works: [] },
    ],
  },
  {
    id: 'animation', title: 'Animation', leather: '#4e2a48',
    line: 'Movement for R6 and R15 characters.',
    chapters: [
      { name: 'Movement', about: 'Idles, walks, runs and jumps.', works: [] },
      { name: 'Combat', about: 'Swings, hits and finishers.', works: [] },
      { name: 'Emotes', about: 'Dances and reactions.', works: [] },
      { name: 'Cutscenes', about: 'Characters and camera together.', works: [] },
    ],
  },
];
