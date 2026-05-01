export type Scene = {
  number: string;
  name: string;
  prompt: string;
  isBuffer?: boolean;
};

export type Episode = {
  id: string;
  name: string;
  filenamePatterns: string[];
  scenes: Scene[];
};

const PIZZA_BOY_SCENES: Scene[] = [
  { number: "00", name: "TITLE CARD", prompt: "Neon pizza-shop signage at night, vaporwave glow, anime title card with PIZZA BOY in chunky kanji-styled lettering, 9:16, 1s hold." },
  { number: "01", name: "HOOK — phone rings", prompt: "Anime kitchen counter, smartphone vibrates next to a pizza box, focus rack to the screen showing INCOMING ORDER, low-light." },
  { number: "02", name: "Boy answers", prompt: "Teen pizza delivery boy picks up phone, Tokyo-by-night street lighting, expression curious." },
  { number: "03", name: "Mounts scooter", prompt: "Boy straps pizza warmer to back of mint-green scooter, neon reflections in chrome, kicks engine to life." },
  { number: "04", name: "City ride", prompt: "Wide low-angle scooter ride through wet city streets, neon signage streaks, 24fps smear motion." },
  { number: "05", name: "Apartment lobby", prompt: "Boy enters dim apartment lobby, flickering fluorescent, elevator doors closing." },
  { number: "06", name: "Hallway approach", prompt: "Walking POV down long hallway, pizza box cradled, door 4B at end, slight horror tension." },
  { number: "07", name: "Knocks", prompt: "Knuckle close-up rapping on door, paint chipping, brass 4B numerals." },
  { number: "08", name: "Door opens — silhouette", prompt: "Door cracks open, backlit silhouette of an elderly woman, eyes glinting, pizza boy framed in doorway." },
  { number: "09", name: "Hands over pizza", prompt: "Pizza box hand-off, woman's wrinkled hands take it, boy smiles politely." },
  { number: "10", name: "Tip in cash", prompt: "Crumpled bills passed back, boy bows slightly, woman's face still in shadow." },
  { number: "11", name: "Door closes", prompt: "Door clicks shut, boy turns to leave, hallway suddenly feels longer." },
  { number: "12", name: "Glances at receipt", prompt: "Boy in elevator alone, unfolds receipt — handwritten note: HELP ME on the back. Eyes widen." },
  { number: "13", name: "TWIST — beat drop", prompt: "Hard cut, color desaturates, low rumble, boy frozen between elevator floors." },
  { number: "14", name: "Sprints back", prompt: "Boy bursts from elevator, sprints down hallway, scooter helmet still in hand." },
  { number: "15", name: "Pounds on door", prompt: "Frantic pounding on door 4B, no answer, boy looks panicked." },
  { number: "16", name: "Door creaks open", prompt: "Door drifts open from a single knock, dark interior, ominous quiet." },
  { number: "17", name: "Steps inside", prompt: "Cautious POV stepping into apartment, kitchen visible, pizza box on floor untouched." },
  { number: "18", name: "Reveal — empty", prompt: "Wide shot of completely empty apartment — no furniture, dust on floor, no resident has lived here in years." },
  { number: "19", name: "Phone buzzes", prompt: "Boy's phone vibrates, screen shows new order: same address, same apartment, customer name redacted." },
  { number: "20", name: "CTA", prompt: "Cut to black, NBC logo glitch-in, text: PART 2 NEXT WEEK · FOLLOW @neonbeachclub, 9:16, 2s hold." },
];

const PIZZA_BOY_BUFFER: Scene[] = [
  { number: "ALT-01", name: "Alt hook — boss yells", prompt: "Pizza shop manager yells at boy, fluorescent kitchen, alt opener.", isBuffer: true },
  { number: "ALT-02", name: "Alt ride — rain", prompt: "Heavier rain ride sequence, neon puddle reflections, alt B-roll.", isBuffer: true },
  { number: "ALT-03", name: "Alt door reveal", prompt: "Alternate door-open angle, side-profile of woman, more menace.", isBuffer: true },
  { number: "ALT-04", name: "Alt twist beat", prompt: "Alternate twist staging — boy reads note in apartment lobby instead of elevator.", isBuffer: true },
  { number: "ALT-05", name: "Alt CTA", prompt: "Alternate CTA card — text-only, slow neon flicker, no logo.", isBuffer: true },
];

export const EPISODES: Episode[] = [
  {
    id: "pizza-boy",
    name: "Pizza Boy",
    filenamePatterns: ["pizza-boy", "pizza", "plot-twist"],
    scenes: [...PIZZA_BOY_SCENES, ...PIZZA_BOY_BUFFER],
  },
  {
    id: "valeria-kane",
    name: "Valeria Kane",
    filenamePatterns: ["valeria-kane", "valeria", "kane"],
    scenes: [],
  },
  {
    id: "the-matriarch",
    name: "The Matriarch",
    filenamePatterns: ["matriarch", "the-matriarch"],
    scenes: [],
  },
  {
    id: "night-missions",
    name: "Night Missions",
    filenamePatterns: ["night-missions", "night-mission", "nm-"],
    scenes: [],
  },
];

export function getEpisode(id: string): Episode | undefined {
  return EPISODES.find((e) => e.id === id);
}

export function sceneKey(number: string): string {
  return `scene-${number.toLowerCase()}`;
}
