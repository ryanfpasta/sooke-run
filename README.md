# Phantom Disturbance Arcade

The landing page (`ryanfpasta.github.io/sooke-run/`) holds all three family games:

- **The Sooke Run**: `/sooke/`
- **Art Farm Jam** (drums; Sock Hop and the classic beat built in, add your own songs): `/jam/`
- **Casino Freakinator**: `/casino/`
- **Casino Freakinator VR**: `/casino-vr/` (WebXR, Meta Quest browser or any screen)

Each game has a ⌂ Arcade button back to the landing page.

# The Sooke Run

A family fan game made from the home movie *Phantom Disturbance: The Reboot*. It has 12 levels in movie order, co-op for 2 players, controller and TV remote support, and a retro post-credits bonus.

**Play:** open the GitHub Pages link for this repository. It works on a phone, a computer or a smart TV browser, and there is nothing to install.

- **Computer:** arrows or A D to move, Space to jump, J for the saber, K for your power, L or ↓ to block. P pauses and M mutes the music.
- **Controller:** A jump, X saber, Y power, B block, Start pause. Plug in two controllers for 2 players.
- **Phone:** turn it sideways and use the on-screen buttons.
- **Smart TV:** use the arrows to move (▲ jumps, ▼ blocks), OK for the saber, the red button for your power and Back to pause.
- **Fire TV Stick (Silk browser):** use the arrows to move, Select for the saber, ▶❚❚ for your power, ⏪ to block, and ⏩ or Back to pause. A USB or Bluetooth controller is the best way to play.

## Phone as a controller (great for Fire TV)

On the TV, open the game, go to the main menu and pick **📱 Phone controller**. Scan the QR code with your phone camera (or open `ryanfpasta.github.io/sooke-run/pad/` and type the 4-letter room code). Turn the phone sideways. Up to 2 phones can join for 2 players. Phones link to the TV over WebRTC using the free PeerJS service, so both need internet.

No phone? Turn on **Easy remote** on the same screen: your Jedi runs on their own, ▲ jumps, OK swings the saber, ▼ blocks and ◀ goes back.

## Casino Freakinator

A bonus game at `ryanfpasta.github.io/sooke-run/casino/` (or the 🎰 Casino Freakinator button on The Sooke Run's main menu): Nanna's Slots, roulette with a trapper hat pocket, craps with Joe, blackjack, a crab-leg buffet game, daily prize wheel and a hat & cape shop. Pretend "Freak Chips" only, never real money. Hats and capes you buy also show up in The Sooke Run on the same device. Music: "Hep Cats" by Kevin MacLeod (incompetech.com), CC BY 4.0.

## Casino Freakinator VR

A walkable 3D casino at `ryanfpasta.github.io/sooke-run/casino-vr/`: craps with Joe, Trapper Hat roulette (flick the wheel), blackjack against the dealer bot and Nanna's Slots (pull the lever). On a Meta Quest, open it in the Quest browser and press Enter VR. Trigger points and places chips, the grip (or trigger) grabs dice, the wheel and the lever. Left stick walks, right stick turns, point at the floor or a table sign to jump there. Put the controllers down to use real hands: pinch to grab, tap the felt to bet. Controllers buzz on dice hits and wins; the stickman calls the numbers; family around the tables cheer, groan and hold up a hand for a high five. Play together: one headset hosts a table and shows a 4-digit code, the others join with it (uses the public PeerJS server). On a computer or phone: click boxes to bet, drag the dice or the wheel, Space plays, arrow keys or WASD walk. Same rules and pretend Freak Chips as the 2D casino. Built with three.js (MIT licence, in `casino-vr/lib`) and PeerJS (MIT). Music: "Hep Cats" by Kevin MacLeod (incompetech.com), CC BY 4.0.

More to do on the casino floor and behind its doors (press the left Y button, the GO badge on your left wrist, or Tab, for the "Where to?" menu):
- Everyone notices you: they turn to face you, wave and say hi as you walk by, and react when you touch them (real hands or a click). Characters are thick cutouts with shadows and a little breathing.
- Kids roam the floor, Garry and Mezzi follow you everywhere (they beg for treats, bark at your wins, and Garry plays fetch), and the ghost dogs Sabian, Darby and Nootka drift around.
- Crab-Leg Buffet (catch crab legs and lobsters, treats go to the dogs, never chocolate), Photo Booth (the family squeezes in, SAVE downloads it), Nanna's Hover Chair ride, and 8 hidden holocrons that each play a family memory.
- Doors: Darth Sanchez's gym (saber duel with water breaks and heart-rate checks, plus saber training), the Freakinator Cinema, a Falcon ride over Sooke (Engage Party Drive!), Art Farm drums, a VR London bike ride, a speeder race to the DQ, the Sooke Potholes with Dad and Uncle Jingles, and the kitchen island home base with your saved progress on the fridge.
- Your progress (holocrons, photos, best scores) is saved in the browser on that headset.
- The tables play like the real ones. Craps: Pass and Don't Pass, Come and Don't Come, Odds, Place bets, Field, hardways and the one-roll center bets (Any 7, Any Craps, Aces, Ace-Deuce, Yo, Boxcars). Blackjack: Imogen and Tawni play the seats beside you (basic strategy), dealer peeks for blackjack, insurance, double, split, surrender. Roulette: inside and outside bets, a marquee of the last results with hot and cold numbers, the dolly on the winning number, REPEAT and x2, and Leanne and Jamie betting with their own coloured chips. Nanna's Slots: 3 reels x 3 rows, up to 5 paylines, Trapper Hat wild, ducks give free spins.
- Art Farm Jam VR: a Guitar Hero-style note highway floats over the drum kit. Yellow = any cymbal, blue = snare or toms, pink = the kick pad. Pick Hep Cats, Sock Hop, Rollin at 5 or the Art Farm Classic beat, or add your own songs (+ ADD SONG, or "Add drum songs" on the page). The game listens to the song and writes the drum chart. Your songs stay in that browser on that device and are never uploaded.
- London Grand Prix: a 2 km race to Big Ben against the family and the Jedi and Sith bots. Steer with a thumbstick (or A/D), grab gold rings for a Party Drive boost, tuck in behind riders to draft. Prizes for the podium.
- Royal Guard saber duels (London): every few hundred metres a Royal Guard bot rides up on your right with a red saber. Block his swing by putting your blade on the red ring (right hand in VR, mouse on a flat screen), then hit him while he glows. Three hits knock him off his bike for +50 chips and a boost.
- Each family member appears once on the casino floor. The cinema starts a movie as soon as you walk in, with big PLAY, SOUND ON and START OVER buttons in front of your seat.
Real hand and controller models: WebXR Input Profiles (MIT). Extra music: "Rollin at 5" by Kevin MacLeod (incompetech.com), CC BY 4.0.

## Credits

- Music: "Sock Hop", "Wholesome", "Hep Cats" and "Rollin at 5" by Kevin MacLeod (incompetech.com), licensed under Creative Commons: By Attribution 4.0 License, http://creativecommons.org/licenses/by/4.0/
- Dog barks: ESC-50 dataset, Karol J. Piczak, freesound.org sound 114280, CC BY-NC
- Costume photos (all via Wikimedia Commons):
  - Sith costume photo by LostplanetKD73, CC BY-SA 4.0
  - Jedi costume photo by Dennis Matheson, CC BY-SA 2.0
  - Senator gown costume photo by Star Wars (Flickr), CC BY 2.0
  - Young Jedi costume photo by big-ashb, CC BY 2.0
  - Jedi costume photo by Star Wars (Flickr), CC BY 2.0
  - Senator gown costume photo by Scott Ruether / Star Wars (Flickr), CC BY 2.0
  - Queen Amidala gown costume photo by Lunchbox Photography, CC BY 2.0
  - Jedi costume photo by Ceibos, CC BY-SA 3.0
  - Gold gown costume photo by Star Wars (Flickr), CC BY 2.0
  - Obi-Wan costume photo by Chris Light, CC BY-SA 4.0
  - Jedi robe photos by Michael Barera, CC BY-SA 4.0
- Other assets:
  - The "Star Jedi" font is by Boba Fonts.
  - Character voices were made with Kokoro TTS.
  - The Art Farm symbol is used with Stef's permission.

In loving memory of Dad ("Pops") and Uncle Tony ("Uncle Jingles").

Star Wars belongs to Lucasfilm Ltd. This is a private family fan game. It is not for sale and not affiliated with Lucasfilm.
- Phone pairing uses PeerJS (MIT) and QR Code Generator by Kazuhiko Arase (MIT).
