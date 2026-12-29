Work on parth33320/tandem_cloud9_riot, starting from the latest main.
Build in 4 stages. For each stage, show a short plan, wait for my
OK, build, test, then stop.

RULES FOR EVERY STAGE
- Do not remove working features. List every file you changed.
- It must run as an independent web app. Do not deploy to Reddit.
- The repo is public: no passwords, keys or database address in files.
- Never force push.
- No scrolling at 390x740 and 390x660. Buttons at least 44px.
- Mostly icons, little text. Original art only.
- No emojis anywhere, including toasts, chat reactions and bot
  messages. No pill shaped buttons. No default browser dropdowns,
  checkboxes or switches.
- Draw our own SVG icons in one matching style: bomb, shield,
  eliminate, category, AI hint, spin, overclock, peek, disarm,
  swap, steal points, steal time, short bet, link, debt, cursor
  trick, team up, boss, lantern, chat, reactions, settings, mute.
- Two themes. Normal: card parlor (brass tokens, wax seals, paper
  tags, wooden rails). Horror: rusted iron, torn red ribbons,
  scratched lettering, splintered wood.
- Every button has a normal, pressed, greyed and waiting look.
- Long press an icon to see its name.
- Before Stage 1 code, show me one sheet with all icons and button
  shapes in both themes, and wait for my OK.
- The server decides every catch, hit and score.
- Ink hits: 4s visual ink, taps pass through, NO button lockout.
- Test with the real server and two players, not a fake server.
- At the end of each stage, tell me the steps to check it myself,
  and send screenshots at both screen sizes.

STAGE 1: FIXES AND SCREEN
- Remove the public/assets/aistudio folder (screenshots and notes
  that players should not be served).
- Question, answers, timer, rank strip and abilities on one screen.
- One card: word and reading on top, thin line, then 4 full-width
  answer rows A-D (at least 48px, up to 2 lines of text).
- Bombs stop at the thin line and never cover the answer rows.
- Tap and lift picks an answer. Dragging moves the catch ring and
  never picks an answer.
- Home screen also fits with no scrolling, including Play with
  friends.
- Inverted controls reorders the 4 rows (not a 2x2 grid).
- Recall card: word tiles replace the answer buttons in the same
  space, max 2 rows.
- Target list: everyone, in rank order. Players who can't be picked
  are greyed with the reason.
- Reveal votes: show perk names and votes left ("1 of 3, 2 left").
- Keep visible without scrolling: Spin and Overclock, Eliminate,
  Category, AI Hint, Bomb, Shield.
- Chat and reactions: two small buttons that open a sheet.
- Reveal: Next card button and top 4 plus my row, with a button
  for the full list.
- Desktop: same card in the middle, chat left, standings right.
- Reveal: the top of the card shows the word's Japanese and Chinese
  meanings side by side with a one-line false friend note. Use
  src/client/data/wordPool.js: meaning_en (split "JP:" and "ZH:";
  true friends have one shared meaning), fun_fact for the note.
  Do not add or rewrite word content.
- Chinese text uses a Chinese font and Japanese text a Japanese
  font.
- Color is never the only sign. Add an icon or word too. Respect
  the phone's reduce motion setting.
- No Team Up in the Reveal. It exists only as the boss button.

STAGE 2: BOMBS AND ABILITIES
- Shop bomb and slot bomb are the same falling bomb, aimed at ONE
  player. Slot bombs fire on their own.
- Default target: highest ranked player who can be hit, skipping the
  attacker. A chosen target wins over the default.
- After a bomb hit, default bombs skip that player until next card.
- Only the targeted player sees and can catch the bomb.
- A catch ring follows finger or mouse, max speed one screen width
  in 0.5 seconds. Bombs and ring are in a front layer.
- Server checks each catch against the bomb path and time, and
  rejects a ring that moved too fast.
- A catch sends the bomb back to the thrower once. The thrower
  catches it or gets inked.
- Bombs fall straight. Add side-edge bounces only after I approve.
- The Overclock hazard bomb still falls on everyone.
- Peek, disarm, swap: default to the highest ranked player the perk
  will work on. If none, grey the button, say why, keep the perk.
- Peek: same guess language shows their pick. Different language
  removes one wrong answer from my own card.
- Fix: disarm must see held bombs. Test peek before and after the
  target locks an answer.
- No hit toasts or banners. Show each ability as a small animation
  on the affected player, with who did it:
  steal points = coins move between names; steal time = timer
  flashes red; cursor trick = heavy or reversed pointer;
  shield = bubble that cracks; link = chain between names;
  disarm = item icon breaks; swap = effect moves to other player;
  bomb = ink splat, and a small splat by the victim's name.
- Short bet and debt: icon for the owner only, story at the end.
- Players who are behind get a bigger catch ring.
- Seal Fate: only the owner's screen and data get the chosen perk.
  Others see only the warning. Test with two players.

STAGE 3: RAID BOSS (KILLER BOT)
- Replace the current "mark the leader" boss with a bot.
- Appears once per game, multiplayer only, on card 3. Gone by the
  end of card 8.
- Starts in last place. Each card it hunts the player just above
  it, takes 10% of their points and moves above them.
- It ignores z-score and catch-up rules, is left out of those
  calculations, and can never win. At the top it leaves.
- One Team Up button, shown only while the boss is there. No
  dropdown. One tap joins. Bots join the same way.
- 3 team hits defeat it. Points it took are shared among helpers.
- A heartbeat sound warns the hunted player.

STAGE 4: HORROR MODE
- A drawn lantern object. Its light circle shrinks as oil drops.
- Below 40% it flickers, no more than 3 flashes a second.
- Scary sounds after the first tap. Mute and no-flash switches.
- Two chained floor hatches, bottom left and right, about 110x64px,
  at least 24px in from screen edges.
- At random times a monster rises: pale face, red eyes, chain
  across the hatch, fingers gripping the boards. Jumpscare if
  ignored.
- Press and hold a hatch to crack it open: empty dark or the
  monster. Empty peek -5% oil, catching it +15%.
- Below 25% green tint and the word "Low". At 0% blackout and
  jumpscare, then reset to 30%. No player is ever removed.
- Reveal pauses oil drain, peeks and jumpscares.
- Small face in the card's top corner looks left or right toward
  the threat, for players with sound off.
- Horror main menu layout: pure black screen. Rough hand-scratched
  red title at top left. Slanted red ribbon buttons with white
  scratched lettering, stacked on the left. The selected button is
  longer and points at a scratched red PLAY beside it. On the
  right, a tall bright red doorway with red light spilling onto the
  floor. In it, a full-body black silhouette with two tiny white
  dot eyes. Fits a phone with no scrolling.
- The menu creature is our own design: not a bear, not a robot
  animal, no top hat.
- Monster look: grey-white cracked skin, dark rings around pink-red
  eyes, forehead wound, long stringy hair, wide open mouth with
  uneven yellow teeth, pale thick-knuckled hands.
- Hatch look: old wooden boards, lid lifts a little to show a
  black gap, thick rusty chain across the front and up one side.
- I may attach pictures for mood only. Do not copy them or put
  them in the repo.
- Do not darken or cover the word and answers.
