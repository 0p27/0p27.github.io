// Everything written on the site lives here. Edit this file and nothing else to add work.
//
// A piece of work looks like one of these:
//   { title: 'Shop menu',  note: 'For a simulator.', image: 'media/shop.jpg' }
//   { title: 'Fire slash', note: 'Sword ability.',   image: 'media/fire.jpg', video: 'media/fire.mp4', loop: 'media/fire-loop.mp4' }
//   { title: 'Round system', note: 'Map vote.',      youtube: 'VIDEO_ID', code: `print("hi")` }
// image is what the wooden frame shows, loop is a short clip that plays in it, video is the full one.
// after: ['@name', 'https://...'] credits the artist whose reference was followed.
// The first piece in `works` hangs in the frame. Tapping the frame shows all of them.
// A frame without work shows its number.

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
    { name: 'Pressure Awakening', works: [{ title: 'Pressure Awakening.', ...clip('pressure-awakening'), after: ['@saltyxvfx', 'https://x.com/saltyxvfx/status/2006115613140279733'],
      note: 'A wind eruption made from curved meshes, with rocks, ground pressure and camera shake.' }] },
    { name: 'Green Slash Combo', works: [{ title: 'Green Slash Combo.', ...clip('green-slash'), after: ['@TerKungTH_FR', 'https://x.com/TerKungTH_FR/status/2130964446009061485'],
      note: 'Four thick 3D blades that break up into leaves.' }] },
    { name: 'Five-Colour Explosion', works: [{ title: 'Five-Colour Explosion.', ...clip('five-colour-explosion'), after: ['@lucivfx', 'https://x.com/lucivfx/status/2093785066845479114'],
      note: 'One stylised explosion in fire, ice, pink, crimson and lavender.' }] },
  ] },
  { id: 'scripting', title: 'Scripting', frames: [
    { name: 'Gameplay', number: 3, works: [{ title: 'Camera shake.', ...clip('pressure-awakening'),
      note: 'Smooth noise plus a kick for every hit. The offset is undone each frame, so the camera never drifts. This is the part that works out the shake.',
      code: `-- envelope at time t: positional studs, rotational degrees, plus the directional kick (pitch, yaw, roll degrees)
function Shake:envelope(t: number): (number, number, number, number, number)
	local pos, rot = self.opts.sustain(t)
	local kp, ky, kr = 0, 0, 0
	for i, imp in ipairs(self.opts.impulses) do
		local dt = t - imp.t
		if dt >= 0 and dt < imp.dur * 2.5 then
			local env = smooth(0, 0.035, dt) * math.exp(-dt / (imp.dur * 0.45)) -- fast attack, damped recovery
			pos = math.max(pos, imp.pos * env)
			rot = math.max(rot, imp.rot * env)
			-- one directional jolt that springs back (a damped half-oscillation), not just more noise
			local kick = imp.rot * smooth(0, 0.03, dt) * math.exp(-dt / (imp.dur * 0.35)) * math.cos(2 * math.pi * 5.5 * dt)
			local d = self.dirs[i]
			kp += kick * d[1] * 0.8
			ky += kick * d[2] * 0.3
			kr += kick * d[3] * 0.6
		end
	end
	return pos, rot, kp, ky, kr
end

function Shake:offset(t: number): CFrame
	local m = self.opts.multiplier()
	if m <= 0 then
		return CFrame.identity
	end
	local pos, rot, kp, ky, kr = self:envelope(t)
	local n, f = self.noise, self.freq
	local px = n(t, f, 1) * pos
	local py = n(t, f, 2) * pos
	local pz = n(t, f, 3) * pos * 0.4
	local pitch = n(t, f * 1.1, 4) * rot + kp
	local yaw = n(t, f * 0.9, 5) * rot * 0.6 + ky
	local roll = n(t, f, 6) * rot * 1.2 + kr
	local p = Vector3.new(px, py, pz) * m
	if p.Magnitude > MAX_POS then
		p = p.Unit * MAX_POS
	end
	pitch = math.clamp(pitch * m, -MAX_ROT, MAX_ROT) + self.opts.lookUp(t) * math.min(m, 1)
	yaw = math.clamp(yaw * m, -MAX_ROT, MAX_ROT)
	roll = math.clamp(roll * m, -MAX_ROT, MAX_ROT)
	return CFrame.new(p) * CFrame.Angles(math.rad(pitch), math.rad(yaw), math.rad(roll))
end` }] },
    { name: 'Combat', number: 4, works: [{ title: 'Slash combo input.', ...clip('green-slash'),
      note: 'Pressing E plays the four hits, with a cooldown. Each hit pulls the character into it.',
      code: `-- Press E: play the green blade combo; each hit pulls the character into it (no character animation yet).
local Players = game:GetService("Players")
local UserInputService = game:GetService("UserInputService")
local GreenSlash = require(game:GetService("ReplicatedStorage"):WaitForChild("GreenSlash"))

local COOLDOWN = 0.8 -- the four hits and dashes are over by ~0.65 s
local player = Players.LocalPlayer
local ready = true

UserInputService.InputBegan:Connect(function(input, processed)
	if processed or input.KeyCode ~= Enum.KeyCode.E or not ready then return end
	local root = player.Character and player.Character:FindFirstChild("HumanoidRootPart") :: BasePart?
	if not root then return end
	ready = false
	GreenSlash.play(root)
	task.delay(COOLDOWN, function() ready = true end)
end)` }] },
  ] },
  { id: 'animation', title: 'Animation', frames: [
    { name: 'Movement', number: 5, works: [] },
    { name: 'Combat', number: 6, works: [{ title: 'Beam cast.', ...clip('frost-surge'),
      note: 'An R6 cast keyed by hand in 34 keyframes: guard, charge between the palms, turn, release and recoil.' }] },
  ] },
  { id: 'ui', title: 'UI', frames: [
    { name: 'Menus', number: 7, works: [] },
    { name: 'HUD', number: 8, works: [] },
  ] },
];
