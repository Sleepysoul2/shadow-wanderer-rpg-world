/* Game content and balance. Change numbers and wording here. */
window.SW = window.SW || {};

SW.data = {
  skills: {
    strength: { name: "Strength", hint: "Exercise and hard effort" },
    vitality: { name: "Vitality", hint: "Water, food and sleep" },
    wisdom: { name: "Wisdom", hint: "Reading and learning" },
    focus: { name: "Focus", hint: "Deep work and craft" },
    discipline: { name: "Discipline", hint: "Order and routine" },
    spirit: { name: "Spirit", hint: "Calm, reflection, people" },
  },
  difficulty: {
    easy: { name: "Minor", xp: 20, skillXp: 15, gold: 10 },
    medium: { name: "Worthy", xp: 35, skillXp: 25, gold: 18 },
    hard: { name: "Perilous", xp: 60, skillXp: 40, gold: 30 },
  },
  // Given once a day, when every quest is complete
  allClear: { xp: 40, gold: 40 },
  /* The town, in the order it comes back. id is what the adventure remembers once a repair is done.
     needs: what must have happened first. ask: what Puff says while it hasn't. gives: what will change in the picture */
  repairs: [
    { id: "hearth", name: "The great fire", cost: 1, ask: "It only burns real effort, something you do in your own world.", gives: "The fire burns again, the sky turns warm, and someone may see the light." },
    { id: "lanterns", name: "Street lanterns", cost: 2, needs: "hearth", ask: "First the great fire. Everything else is lit from it.", gives: "Both street lanterns light up." },
    { id: "market", name: "Silas\u2019s market", cost: 4, needs: "silas", lock: "Bring Silas home from Whispering Woods first.", ask: "A market needs a merchant. Maybe there is one in Whispering Woods.", gives: "His striped stall opens beside the road." },
    { id: "lights", name: "The Keeper\u2019s lights", cost: 5, needs: "keeper", lock: "Needs someone from the Sunken Chapel. That stage isn\u2019t built yet.", ask: "Somebody used to hang lights here. I wonder where they went.", gives: "String lights cross the square and the bell tower window glows." },
    { id: "forge", name: "Garrick\u2019s forge", cost: 6, needs: "garrick", lock: "Needs someone from Broken Crown Keep. That stage isn\u2019t built yet.", ask: "It\u2019s too quiet. A town should have hammering.", gives: "The anvil returns, with its glow and smoke." },
    { id: "houses", name: "The houses", cost: 8, needs: "mira", lock: "Needs someone from the Hollow Depths. That stage isn\u2019t built yet.", ask: "The windows are still dark. Not forever, though.", gives: "Roofs are mended, windows light up, and flowers grow." },
  ],
  // done: what the adventure remembers when the stage is finished. soon: not built yet
  stages: [
    { id: "hearth", name: "The Last Hearth", level: 1, done: "hearth", goal: "Wake in a dead town and find the great fire." },
    { id: "woods", name: "Whispering Woods", level: 2, done: "silas", goal: "Follow the footprints through the old trees." },
    { id: "chapel", name: "The Sunken Chapel", level: 3, goal: "Something still rings the bell under the water.", soon: true },
  ],
  // What each level brings, for the Growth panel
  growth: [
    [1, "Lost Wanderer", "Worn cloak, short sword"], [2, "The woods road", "Whispering Woods opens"], [3, "Duskwalker", "A new title"], [5, "Veil Warden", "Real sword, Puff gets a tail"],
    [8, "Umbral Knight", "A new title"], [12, "Voidbound", "Armor, and Puff grows wings"], [16, "Herald of Night", "A new title"], [20, "Eclipse Sovereign", "A greatsword, and Puff turns gold"],
  ],
  // Daily chest gold by streak day, repeating every 7 days
  chest: [15, 20, 25, 35, 45, 60, 100],
  charXp: (level) => 100 + (level - 1) * 50, // XP needed to leave this level
  skillXp: (level) => 50 + (level - 1) * 25,
  titles: [
    [1, "Lost Wanderer"], [3, "Duskwalker"], [5, "Veil Warden"], [8, "Umbral Knight"], [12, "Voidbound"], [16, "Herald of Night"], [20, "Eclipse Sovereign"],
  ],
  startingQuests: [
    { title: "Train the Body", note: "Exercise for 30 minutes", skill: "strength", diff: "hard" },
    { title: "Draught of Clarity", note: "Drink 8 glasses of water", skill: "vitality", diff: "easy" },
    { title: "Study the Ancient Tomes", note: "Read for 20 minutes", skill: "wisdom", diff: "medium" },
    { title: "Hone the Craft", note: "One hour of deep, undistracted work", skill: "focus", diff: "hard" },
    { title: "Restore the Sanctum", note: "Tidy your space for 10 minutes", skill: "discipline", diff: "easy" },
    { title: "Stillness of the Void", note: "Meditate for 10 minutes", skill: "spirit", diff: "medium" },
  ],
  startingRewards: [
    { title: "An hour of gaming, guilt free", cost: 80 },
    { title: "Order your favourite meal", cost: 200 },
    { title: "A slow evening with a film", cost: 120 },
  ],
  shop: [
    { id: "elixir", kind: "use", icon: "elixir", name: "Elixir of Insight", text: "Doubles all XP from your next quest.", cost: 60 },
    { id: "ward", kind: "use", icon: "ward", name: "Streak Ward", text: "Protects your streak through one missed day.", cost: 90 },
    { id: "violet", kind: "cloak", name: "Voidweave Cloak", text: "The cloak you awoke in.", cost: 0 },
    { id: "crimson", kind: "cloak", name: "Bloodmoon Cloak", text: "Dyed under a red eclipse.", cost: 150 },
    { id: "midnight", kind: "cloak", name: "Tidefall Cloak", text: "Deep blue from a drowned city.", cost: 150 },
    { id: "ashen", kind: "cloak", name: "Ashen Cloak", text: "Grey as the last ember.", cost: 220 },
    { id: "violet", kind: "spirit", name: "Puff's own coat", text: "Puff, just as you met him.", cost: 0 },
    { id: "azure", kind: "spirit", name: "Azure Soul", text: "Puff in cold starlight blue.", cost: 180 },
    { id: "verdant", kind: "spirit", name: "Verdant Soul", text: "Puff in the green of the elder forest.", cost: 180 },
    { id: "gilded", kind: "spirit", name: "Gilded Soul", text: "Puff in molten gold.", cost: 300 },
  ],
  // What Puff says over the town
  whispers: {
    idle: ["Hi! That tickles.", "I like it when you're here.", "Did you hear something? Me neither. Good.", "One quest is enough. Really."],
    missed: ["You're back! I missed you.", "I kept your place. I missed you!"],
    none: ["A new day! Which quest first?", "A small one is fine. Like a glass of water."],
    some: ["You did that! You really did!", "Look, a spark!", "That one felt warm."],
    all: ["All of them! Now we rest.", "Everything done. I'm so proud I could float. Wait."],
    built: ["Look what you did!"],
  },
};
