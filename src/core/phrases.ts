import { addDays, daysBetween, isValidDate, weekday } from "./dates";

/** Turns the way people type and speak into the plain form that chat.ts reads: digits, wallet names and dates. */

const values = (list: string, start: number, step = 1): [string, number][] =>
  list
    .split(" ")
    .flatMap((words, i) =>
      words.split("/").map((w): [string, number] => [w, start + i * step]),
    );
const NUMBERS = new Map<string, number>([
  ...values(
    "one two three four five six seven eight nine ten eleven twelve thirteen fourteen fifteen sixteen seventeen eighteen nineteen",
    1,
  ),
  ...values(
    "twenty thirty forty/fourty fifty sixty seventy eighty ninety",
    20,
    10,
  ),
  ...values(
    "isa/isang/uno dalawa/dalawang/dos tatlo/tatlong/tres apat/kwatro/kuwatro lima/limang/singko anim/sais/sisi pito/pitong/syete/siyete walo/walong/otso siyam/nwebe/nuwebe sampu/sampung/dyes/diyes onse dose trese katorse kinse",
    1,
  ),
  ...values(
    "dalawampu/bente/beynte tatlumpu/trenta/treinta apatnapu/kwarenta/kuwarenta limampu/singkwenta/singkuwenta animnapu/sisenta/saisenta pitumpu/sitenta/setenta walumpu/otsenta siyamnapu/nobenta",
    20,
    10,
  ),
  ["sandaan", 100],
]);
const HUNDRED = /^(?:hundreds?|daan|daang|raan|raang|[sc]y?ientos?)$/;
const THOUSAND = /^(?:thousands?|libo|libong|mil)$/;
const PESO = /^(?:pesos?|piso|php)\b/i;

const isNumberWord = (w = "") =>
  NUMBERS.has(w) || HUNDRED.test(w) || THOUSAND.test(w);

/** "one hundred twenty" becomes 120, and "one fifty" 150. Small counts stay as words: "one coffee", "lunch for two". */
function numberWords(text: string): string {
  const tokens = text
    .replace(/pu['’]t\b/gi, "pu")
    .replace(/\b([a-z]+)-(?=([a-z]+))/gi, (pair, a: string, b: string) =>
      isNumberWord(a.toLowerCase()) && isNumberWord(b.toLowerCase())
        ? `${a} `
        : pair,
    )
    .split(" ");
  const plain = tokens.map((t) => t.toLowerCase().replace(/[.,!?]+$/, ""));
  const out: string[] = [];
  for (let i = 0; i < tokens.length;) {
    let total = 0;
    let current = 0;
    let end = i;
    for (let j = i; j < tokens.length; j++) {
      const word = plain[j]!;
      const value = NUMBERS.get(word);
      if (HUNDRED.test(word)) current = (current || 1) * 100;
      else if (THOUSAND.test(word)) {
        total += (current || 1) * 1000;
        current = 0;
      } else if (value !== undefined) {
        const joins =
          value < 10
            ? current % 10 === 0 && current % 100 !== 10
            : current % 100 === 0;
        if (joins) current += value;
        else if (value >= 10 && current < 10) current = current * 100 + value;
        else break;
      } else if (
        end > i &&
        /^(?:and|na|at)$/.test(word) &&
        (current >= 100
          ? isNumberWord(plain[j + 1])
          : HUNDRED.test(plain[j + 1] ?? "") ||
            THOUSAND.test(plain[j + 1] ?? ""))
      )
        continue;
      else break;
      end = j + 1;
      if (tokens[j]!.length !== word.length) break; // punctuation ends the number
    }
    total += current;
    if (end > i && (total >= 10 || PESO.test(tokens[end] ?? ""))) {
      out.push(total + tokens[end - 1]!.slice(plain[end - 1]!.length));
      i = end;
    } else out.push(tokens[i++]!);
  }
  return out.join(" ");
}

const UNITS =
  "pcs?|pieces?|piraso|cups?|kg|kilos?|grams?|ml|liters?|litro|sticks?|packs?|sachets?|bottles?|cans?|slices?|orders?|days?|weeks?|months?|araw|linggo|buwan|x";

/** A quantity keeps its number joined to its unit ("2_pcs"), so it is never taken for a price. */
export const normalize = (input: string): string =>
  numberWords(
    input
      .trim()
      .replace(/\s+/g, " ")
      .replace(/\b(?:7|seven)[ -]?(?:eleven|11)\b/gi, "7-eleven"),
  )
    .replace(/\bg[ -]cash\b/gi, "gcash")
    .replace(/\bgo[ -]?(?:tyme|time)\b/gi, "gotyme")
    .replace(/\bpay ?maya\b/gi, "maya")
    .replace(new RegExp(`\\b(\\d{1,3}) (${UNITS})\\b(?! ago)`, "gi"), "$1_$2");

const MONTHS = "jan feb mar apr may jun jul aug sep oct nov dec".split(" ");
const MONTH_DAY =
  /\b(jan(?:uary)?|feb(?:ruary)?|mar(?:ch)?|apr(?:il)?|may|june?|july?|aug(?:ust)?|sept?(?:ember)?|oct(?:ober)?|nov(?:ember)?|dec(?:ember)?)\.? (\d{1,2})(?:st|nd|rd|th)?\b(?![.,]?\d| ?(?:php|pesos?))/i;
const WEEKDAYS = [
  "sunday",
  "monday|lunes",
  "tuesday|martes",
  "wednesday|miyerkules",
  "thursday|huwebes",
  "friday|biyernes",
  "saturday|sabado",
];
const WEEKDAY = new RegExp(
  `\\b(?:(last|noong|nung|this|ngayong) )?(${WEEKDAYS.join("|")})\\b`,
  "i",
);
const YESTERDAY = /\b(?:yesterday|last night|kahapon|kagabi)\b/i;
const DAYS_AGO = /\b(\d{1,2}) days? ago\b/i;
const TOMORROW = /\b(?:tomorrow|bukas)\b/i;
/** A month and day further back than this is taken to mean a day still to come. */
const FAR_BACK = 60;

/** Finds the day a message is about and removes it. `date` is null when that day has not come yet. */
export function takeDate(
  text: string,
  today: string,
): { date: string | null; text: string } {
  const without = (match: RegExpExecArray) =>
    (text.slice(0, match.index) + text.slice(match.index + match[0].length))
      .replace(/\s+/g, " ")
      .trim();
  let match = TOMORROW.exec(text);
  if (match) return { date: null, text: without(match) };
  match = YESTERDAY.exec(text);
  if (match) return { date: addDays(today, -1), text: without(match) };
  match = DAYS_AGO.exec(text);
  if (match)
    return { date: addDays(today, -Number(match[1])), text: without(match) };
  match = MONTH_DAY.exec(text);
  if (match) {
    const month = String(
      MONTHS.indexOf(match[1]!.slice(0, 3).toLowerCase()) + 1,
    ).padStart(2, "0");
    const inYear = (year: number) =>
      `${year}-${month}-${match![2]!.padStart(2, "0")}`;
    const year = Number(today.slice(0, 4));
    const date = inYear(year) > today ? inYear(year - 1) : inYear(year);
    if (isValidDate(date))
      return {
        date: daysBetween(date, today) > FAR_BACK ? null : date,
        text: without(match),
      };
  }
  match = WEEKDAY.exec(text);
  if (match) {
    const day = WEEKDAYS.findIndex((names) =>
      names.split("|").includes(match![2]!.toLowerCase()),
    );
    const back = (weekday(today) - day + 7) % 7;
    return {
      date: addDays(
        today,
        -(back === 0 && /last|noong|nung/i.test(match[1] ?? "") ? 7 : back),
      ),
      text: without(match),
    };
  }
  return { date: today, text };
}

/** One typing slip apart: a letter changed, missing, added, or two swapped. */
export function almost(a: string, b: string): boolean {
  if (a[0] !== b[0] || Math.abs(a.length - b.length) > 1) return false;
  let i = 0;
  while (i < a.length && a[i] === b[i]) i++;
  return (
    a.slice(i + 1) === b.slice(i + 1) ||
    a.slice(i + 1) === b.slice(i) ||
    a.slice(i) === b.slice(i + 1) ||
    (a[i] === b[i + 1] &&
      a[i + 1] === b[i] &&
      a.slice(i + 2) === b.slice(i + 2))
  );
}
