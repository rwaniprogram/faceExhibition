// Where our own Vercel project (the api/ folder of this repo) answers. The OpenAI key lives only in
// that project's settings (OPENAI_API_KEY), never here. Empty: the couple picture is not offered.
// A different one can be tried with ?server=https://... in the address.
export const SERVER = "";
export function serverBase(params) {
  const asked = params?.get?.("server");
  return /^https:\/\/[a-z0-9.-]+$/i.test(asked ?? "") ? asked : SERVER;
}
