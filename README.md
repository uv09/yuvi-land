# Yuvi Land 2027

A little 3D town for a group of friends. Each friend types their name and the door key from their invite,
unwraps the home that was ready for them, reads a sealed letter only they can open, pins dreams to a vision
board, leaves anonymous postcards, walks the town with everyone live, chats, dances, and plays everyone's songs right inside the game.

It is a static site (GitHub Pages) with Firebase for sign-in and live data:

- `index.html`, `style.css`, `app.js`: the town.
- `world.js`: the walkable 3D town (three.js).
- `avatar.js`: the characters and the character studio (hair, outfits, glasses, goggles, hats, extras).
- `scenery.js`: the sunset sky, the light and shadows, trees, and the cosy corners on the lawn.
- `fire.js`: sign-in with door keys, and the live database, presence and fireworks on Firebase.
- `fire-config.js`: the Firebase web settings. They are public by design.
- `database.rules.json`: the access rules, pasted into the Firebase console (Realtime Database, Rules).
  They let only invited friends in, and let each sealed letter be fetched only by its friend and the host.
