#!/usr/bin/env node
/**
 * Arma un Collection Postman v2.1 importable en Desktop (Import → File).
 *
 * Copiá/adaptá esta plantilla del kit (o el export-v21.mjs del WI comparable) cuando
 * /postman-api tenga muchos endpoints. Salida: {NombreModulo}-{id}.postman_collection.json
 * en la misma carpeta que la colección v3 (paridad wi-6900).
 *
 * Uso:
 *   node build-collection-v21.mjs --spec wi-3215.spec.json
 *   node build-collection-v21.mjs --id 3215 --module Promotions --name "Promotions #3215" --consultas consultas.json --grabas grabas.json
 *
 * Spec / ítem: { name, route, method?, bodyFile?, status?, anonymous? }
 * bodyFile es relativo al spec o a --bodiesDir.
 */
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { randomUUID } from "node:crypto";

const SCHEMA = "https://schema.getpostman.com/json/collection/v2.1.0/collection.json";

function printHelp() {
  process.stdout.write(`build-collection-v21.mjs — Collection Postman v2.1

Uso:
  node build-collection-v21.mjs --spec <archivo.json>
  node build-collection-v21.mjs --id <wi> --name <nombre> [--module Promotions] [--outDir dir] [--consultas json] [--grabas json] [--bodiesDir dir]

Spec:
  { "id", "name", "module?", "outDir?", "consultas": [...], "grabas": [...] }
  Ítem: { "name", "route", "method?", "bodyFile?", "status?", "anonymous?" }
  Salida por defecto: {module}-{id}.postman_collection.json (si no hay module: wi-{id}.postman_collection.json)
`);
}

function parseArgs(argv) {
  const flags = {};
  for (let i = 0; i < argv.length; i += 1) {
    const token = argv[i];
    if (token === "--help" || token === "-h") {
      flags.help = true;
      continue;
    }
    if (token.startsWith("--")) {
      const key = token.slice(2);
      const next = argv[i + 1];
      if (!next || next.startsWith("--")) flags[key] = true;
      else {
        flags[key] = next;
        i += 1;
      }
    }
  }
  return flags;
}

function readJson(path) {
  return JSON.parse(readFileSync(path, "utf8"));
}

function asItems(value, baseDir) {
  if (value == null || value === true) return [];
  if (Array.isArray(value)) return value;
  const text = String(value).trim();
  if (text.startsWith("[") || text.startsWith("{")) {
    const parsed = JSON.parse(text);
    return Array.isArray(parsed) ? parsed : [parsed];
  }
  const parsed = readJson(resolve(baseDir, text));
  return Array.isArray(parsed) ? parsed : [parsed];
}

function normalizePath(route) {
  let path = String(route ?? "").trim();
  path = path.replace(/^\{\{\s*baseUrl\s*\}\}/, "");
  if (!path.startsWith("/")) path = `/${path}`;
  path = path.replace(/\{([A-Za-z_][\w]*)\}/g, "{{$1}}").replace(/:([A-Za-z_][\w]*)/g, "{{$1}}");
  return path;
}

function toUrl(route) {
  return `{{baseUrl}}${normalizePath(route)}`;
}

function testEvent(status) {
  const code = Number.isFinite(status) ? status : 200;
  return {
    listen: "test",
    script: {
      type: "text/javascript",
      exec: [
        'pm.test("status 2xx", function () {',
        `  pm.response.to.have.status(${code});`,
        "});",
      ],
    },
  };
}

function loadBody(bodyFile, bodiesDir, specDir) {
  if (!bodyFile) return null;
  const candidates = [
    resolve(bodyFile),
    bodiesDir ? resolve(bodiesDir, bodyFile) : null,
    specDir ? resolve(specDir, bodyFile) : null,
    specDir ? resolve(specDir, "bodies", bodyFile) : null,
  ].filter(Boolean);
  const candidate = candidates.find((path) => existsSync(path));
  if (!candidate) {
    throw new Error(`No se encontró bodyFile ${bodyFile}`);
  }
  const raw = readFileSync(candidate, "utf8");
  try {
    return JSON.stringify(JSON.parse(raw), null, 2);
  } catch {
    return raw.trim();
  }
}

function toRequest(item, bodiesDir, specDir, fallbackMethod) {
  const method = String(item.method || fallbackMethod || "GET").toUpperCase();
  const header = [];
  if (!item.anonymous) header.push({ key: "Authorization", value: "Bearer {{token}}" });
  const rawBody = loadBody(item.bodyFile, bodiesDir, specDir);
  const request = {
    method,
    header,
    url: toUrl(item.route),
  };
  if (rawBody != null) {
    header.push({ key: "Content-Type", value: "application/json" });
    request.body = {
      mode: "raw",
      raw: rawBody,
      options: { raw: { language: "json" } },
    };
  }
  return {
    name: item.name || `${method} ${normalizePath(item.route)}`,
    request,
    event: [testEvent(item.status)],
  };
}

function folder(name, items) {
  return { name, item: items };
}

function buildCollection(spec, options) {
  const id = String(spec.id ?? options.id ?? "").trim();
  if (!id) throw new Error("Falta --id o spec.id");
  const name = String(spec.name ?? options.name ?? `WI ${id}`).trim();
  const specDir = options.specDir;
  const bodiesDir = options.bodiesDir;
  const consultas = asItems(spec.consultas ?? options.consultas, specDir).map((item) =>
    toRequest(item, bodiesDir, specDir, "GET"),
  );
  const grabas = asItems(spec.grabas ?? options.grabas, specDir).map((item) =>
    toRequest(item, bodiesDir, specDir, "POST"),
  );
  if (consultas.length + grabas.length === 0) {
    throw new Error("No hay consultas ni grabas para armar la colección.");
  }
  const item = [];
  if (consultas.length) item.push(folder("Consultas", consultas));
  if (grabas.length) item.push(folder("Grabas", grabas));
  return {
    info: {
      _postman_id: randomUUID(),
      name,
      description: spec.description || `Endpoints WI ${id}. Import → File en el workspace del team. Token solo en Postman.`,
      schema: SCHEMA,
    },
    item,
    variable: [
      { key: "baseUrl", value: "" },
      { key: "token", value: "" },
    ],
  };
}

function moduleFileName(moduleName, id) {
  const safe = String(moduleName || "").replace(/[^\w.-]+/g, "");
  if (safe) return `${safe}-${id}.postman_collection.json`;
  return `wi-${id}.postman_collection.json`;
}

function resolveOutFile(spec, options, id) {
  const fileName = moduleFileName(spec.module ?? options.module, id);
  if (options.out) return resolve(options.cwd, options.out);
  const outDir = spec.outDir || options.outDir || join("postman", "collections", `wi-${id}`);
  return resolve(options.cwd, outDir, fileName);
}

function main(argv) {
  const flags = parseArgs(argv);
  if (flags.help) {
    printHelp();
    return;
  }
  const cwd = process.cwd();
  let spec = {};
  let specDir = cwd;
  if (flags.spec) {
    const specPath = resolve(cwd, flags.spec);
    spec = readJson(specPath);
    specDir = dirname(specPath);
  }
  const bodiesDir = flags.bodiesDir ? resolve(cwd, flags.bodiesDir) : specDir;
  const collection = buildCollection(spec, {
    id: flags.id,
    name: flags.name,
    module: flags.module,
    consultas: flags.consultas,
    grabas: flags.grabas,
    specDir,
    bodiesDir,
  });
  const id = String(spec.id ?? flags.id);
  const outFile = resolveOutFile(
    spec,
    { cwd, out: flags.out, outDir: flags.outDir, module: flags.module },
    id,
  );
  mkdirSync(dirname(outFile), { recursive: true });
  writeFileSync(outFile, `${JSON.stringify(collection, null, 2)}\n`, "utf8");
  process.stdout.write(`${outFile}\n`);
}

const isMain = process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url);
if (isMain) {
  try {
    main(process.argv.slice(2));
  } catch (error) {
    process.stderr.write(`${error instanceof Error ? error.message : error}\n`);
    process.exitCode = 1;
  }
}

export { SCHEMA, buildCollection, moduleFileName, toUrl };
