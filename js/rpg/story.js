/* Every word spoken in Stages 1 and 2. Change wording here.
   talks: [who, face, text], or { ask: [[what you say, ...the answers]] } where you pick one.
   bubbles: said once, over Puff, when you come between l and r. `after` and `until` name things that have happened */
SW.story = {
  talks: {
    hello: [
      ["puff", "scared", "Oh! You\u2019re awake. I was starting to think nobody was left."],
      { ask: [["Who are you?", ["puff", "", "I\u2019m Puff. I\u2019m your friend. You said so yourself, before you forgot everything."]],
        ["Where is everyone?", ["puff", "scared", "Gone. One night the great fire went out, and everybody went with it."]]] },
      ["puff", "happy", "This was The Last Hearth. The fire is just up the road. Come on, I\u2019ll fly next to you!"],
    ],
    cold: [
      ["puff", "scared", "It won\u2019t burn wood. It only burns real effort, something you do in your own world."],
      ["puff", "happy", "Finish one real quest. A small one is fine, like a glass of water. That makes a spark. I\u2019ll wait right here!"],
    ],
    lit: [["puff", "happy", "It\u2019s burning! You did that. You really did that!"]],
    tam: [
      ["tam", "", "I thought nobody was coming back."],
      { ask: [["Where is everyone?", ["tam", "", "I don\u2019t know. I was waiting for my mother."]]] },
      ["puff", "brave", "We\u2019ll find her. I promise."],
    ],
    tamLater: [["tam", "", "I\u2019ll keep the fire company."]],
    silas: [
      ["silas", "", "Ah. The whispering stopped. You have no idea how tired I was of that voice."],
      ["silas", "", "Silas. I sell things. Mostly to ghosts, lately, and ghosts never have change."],
      { ask: [["Have you seen Tam\u2019s mother?", ["silas", "", "A woman with a lantern? She went to the Sunken Chapel, calling for her boy."]],
        ["Come back to the town.", ["silas", "", "There is a fire again? Then there are customers. I\u2019m on my way."], ["silas", "", "If you\u2019re after the lantern woman, she went to the Sunken Chapel."]]] },
      ["puff", "sleepy", "A chapel that sank. Great. I love being wet."],
    ],
    silasLater: [["silas", "", "There is a fire again? Then there are customers."]],
  },
  // where the camera looks at the end of Stage 1
  others: "There are other places. Maybe... maybe someone else is still waiting.",
  bubbles: [
    { id: "p-shades", l: 19430, r: 19640, face: "scared", until: "hearth", text: "Shades! That\u2019s what\u2019s left when light leaves a place. Hit them!" },
    { id: "p-two", l: 20240, r: 20420, face: "brave", until: "hearth", text: "Two more. Roll through them if they jump!" },
    { id: "p-cold", l: 20790, r: 20960, face: "scared", until: "hearth", text: "There it is. The great fire. It\u2019s so cold\u2026" },
    { id: "p-woods", l: 100, r: 700, face: "scared", text: "Whispering Woods. Don\u2019t listen to the whispers. They\u2019re mostly rude." },
    { id: "p-candles", l: 960, r: 1300, face: "", text: "Candles! Somebody has been praying here, and not long ago." },
    { id: "p-armor", l: 1520, r: 1800, face: "scared", text: "That one wears armor. Watch his arm: when he lifts it, roll." },
    { id: "p-wisps", l: 5900, r: 6420, face: "", text: "Mind the wisps up high. They throw little lights. Pretty, but ouch." },
    { id: "p-name", l: 10560, r: 10790, face: "scared", until: "whisperer", text: "Do you hear that? It\u2019s saying your name\u2026" },
  ],
  hints: [
    { id: "h-jump", l: 19860, r: 19990, text: "Space to jump the gap. You can also climb down and walk across." },
    { id: "h-fight", l: 19300, r: 19480, text: "J to strike, L to roll. When it rears up, move." },
  ],
  // the road through each stage, for the map in the pause menu. Places are named once you have been there
  map: { hearth: ["The Last Hearth", ["homes", "well", "footbridge", "square"], "Whispering Woods"], woods: ["Whispering Woods", ["stones", "watch", "cross", "ravine", "aqueduct", "ashmere", "crypt", "king", "bridge"], "The Sunken Chapel"] },
};
