// Settings for the exhibition.
// The couple picture: the address of our own Vercel project (the api/ folder of this repo), which
// holds the OpenAI key (OPENAI_API_KEY in its settings). Empty: the picture is not offered, and no
// photo ever leaves this computer. Can be tried with ?server=https://... in the address.
export const SERVER = "";
// ARTIFICIAL: how long (ms) an empty screen waits before going back to the start.
export const IDLE = { ask: 90000, read: 90000, card: 40000 };
