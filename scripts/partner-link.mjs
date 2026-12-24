#!/usr/bin/env node
// رابط حملة App Store لكل جهة. الاستعمال: node scripts/partner-link.mjs --pt <رقم المزوّد> --ct <رمز الجهة>
// pt من App Store Connect (App Analytics، «Campaign Links»)؛ لا يُخمَّن. ct حتى 40 حرفًا لاتينيًا أو رقمًا.
import { fileURLToPath } from "node:url";

export const PLAIN = "https://apps.apple.com/app/id6791255718";

export function partnerLink({ pt, ct } = {}) {
  if (pt !== undefined && !/^\d{1,20}$/.test(pt)) throw new Error("pt يجب أن يكون أرقامًا فقط");
  if (ct !== undefined && !/^[A-Za-z0-9_-]{1,40}$/.test(ct)) throw new Error("ct يقبل حروفًا لاتينية وأرقامًا و- و_ حتى 40");
  if (!pt || !ct) return { url: PLAIN, warning: "بلا pt وct معًا لا تُقاس الحملة: هذا الرابط العادي." };
  return { url: `${PLAIN}?pt=${pt}&ct=${ct}&mt=8` };
}

export function parseArgs(argv) {
  const out = {};
  for (let i = 0; i < argv.length; i += 2) {
    const name = argv[i].replace(/^--/, "");
    if ((argv[i] !== "--pt" && argv[i] !== "--ct") || argv[i + 1] === undefined) throw new Error(`وسيط غير معروف أو بلا قيمة: ${argv[i]}`);
    out[name] = argv[i + 1];
  }
  return out;
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  try {
    const { url, warning } = partnerLink(parseArgs(process.argv.slice(2)));
    if (warning) console.error(`تنبيه: ${warning}`);
    console.log(url);
  } catch (error) {
    console.error(error.message);
    process.exit(2);
  }
}
