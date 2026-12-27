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
  // What each repair in the village costs. The key is what the adventure remembers once it is done
  sparks: { hearth: 1 },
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
    { id: "violet", kind: "spirit", name: "Void Soul", text: "Your spirit's true flame.", cost: 0 },
    { id: "azure", kind: "spirit", name: "Azure Soul", text: "Cold starlight, quietly burning.", cost: 180 },
    { id: "verdant", kind: "spirit", name: "Verdant Soul", text: "A wisp of the elder forest.", cost: 180 },
    { id: "gilded", kind: "spirit", name: "Gilded Soul", text: "Molten gold given a will.", cost: 300 },
  ],
  // What the Void Spirit says
  whispers: {
    idle: ["The moon is patient. So am I.", "One quest is enough to keep the flame.", "I can hear the citadel humming tonight.", "Small steps still leave footprints in stone."],
    none: ["A new day, Wanderer. Which quest first?", "The seals are cold. Break one."],
    some: ["Good. The void remembers effort.", "The runes grow brighter. Go on."],
    all: ["Every seal is broken. Rest well tonight.", "The sanctum is alight. You did that."],
  },
};
