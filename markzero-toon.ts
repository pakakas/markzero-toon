import { decode } from "../src/pap.ts";
import { encode as encodeMacro } from "../src/pap.ts" with { type: 'macro' };
import { mergeHelp } from "../src/help.ts" with { type: 'macro' };
import { existsSync, readFileSync } from "node:fs";

const papHelp = encodeMacro(mergeHelp({
  usage: "markzero-toon <file>",
  command_desc: "Convert MarkZero notation to TOON format",
  flag: [],
  desc: []
}));

export function help(decoder?: (pap: string) => void) {
  if (decoder) decoder(papHelp);
  else process.stdout.write(papHelp + '\n');
}

export function toToon(data: any, indent = "", isListItem = false): string | null {
  try {
    const quote = (s: any) => {
      const str = String(s);
      const needsQuoting =
        str === "" ||
        /^\\s|\\s$/.test(str) ||
        ["true", "false", "null"].includes(str) ||
        (!isNaN(Number(str)) && str.trim() !== "") ||
        /[:"\\\\\\[\\]{}]/.test(str) ||
        str.includes(",") ||
        str.startsWith("-");

      if (needsQuoting) {
        return `"${str.replace(/\\/g, "\\\\").replace(/"/g, "\\\"").replace(/\\n/g, "\\n")}"`;
      }
      return str;
    };

    if (data === null || data === undefined) return "null";
    if (typeof data !== 'object') return quote(data);
    
    if (Array.isArray(data)) {
        if (data.length === 0) return "[]";
        const items = data.map(item => {
           const res = toToon(item, indent + "  ", true);
           return res === null ? "[Error]" : res;
        }).join(`\n${indent}- `);
        return `[${data.length}]:\n${indent}- ${items}`;
    }

    const keys = Object.keys(data).filter(k => k !== 'title'); // Ignore MarkZero title metadata
    if (keys.length === 0) return "{}";

    const lines = keys.map((k, i) => {
      const val = (data as any)[k];
      const prefix = (isListItem && i === 0) ? "" : indent;

      if (typeof val === 'object' && val !== null) {
        const sub = toToon(val, indent + "  ");
        if (isListItem && i === 0 && Array.isArray(val)) {
           return `${k}${sub}`;
        }
        return `${prefix}${k}:\n${indent}  ${sub}`;
      }
      return `${prefix}${k}: ${quote(val)}`;
    });
    return lines.join("\n");
  } catch { return null; }
}

export function renderToon(blocks: any[]): string {
    return blocks.map(block => {
        const title = (block as any).title;
        let out = "";
        if (title) out += `=== ${title} ===\n`;
        out += toToon(block);
        return out;
    }).join("\n\n").trim();
}

export async function run(args: string[], decoder?: (pap: string) => void) {
  const isHumanHelp = args.includes('--h') || args.includes('--ha') || args.includes('--ah') || args.includes('-hasci') || args.includes('-hascii') || args.includes('--hasci') || args.includes('--hascii');

  if (args.includes('--help') || args.includes('-h') || isHumanHelp) {
    if (isHumanHelp && !decoder) {
      const { mark0ToAscii } = await import('../.internal/pakakas-konsep/markzero-ascii.ts');
      help(mark0ToAscii);
    } else {
      help(decoder);
    }
    return;
  }

  const positional = args.filter(a => !a.startsWith("-"));
  
  let input = "";
  if (positional.length > 0) {
      const file = positional[0]!;
      if (existsSync(file)) {
          input = readFileSync(file, "utf-8");
      } else {
          input = file;
      }
  } else {
      input = await Bun.stdin.text();
  }

  if (!input.trim()) return;

  try {
      const blocks = decode(input.trim());
      console.log(renderToon(blocks));
  } catch (e) {
      console.error(`❌ markzero-toon: Failed to decode MarkZero: ${(e as Error).message}`);
      process.exit(1);
  }
}

if (import.meta.main) {
  run(process.argv.slice(2));
}
