import assert from "node:assert/strict";
import test from "node:test";
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import { spawnSync } from "node:child_process";

const kitRoot = join(dirname(fileURLToPath(import.meta.url)), "../..");
const script = join(kitRoot, "templates", "postman", "build-collection-v21.mjs");

test("build-collection-v21 nombra {module}-{id}.postman_collection.json", async () => {
  const mod = await import(pathToFileURL(script).href);
  assert.equal(mod.moduleFileName("Promotions", "6900"), "Promotions-6900.postman_collection.json");
  assert.equal(mod.moduleFileName("PromotionScheme", "6852"), "PromotionScheme-6852.postman_collection.json");
  assert.equal(mod.moduleFileName("", "3215"), "wi-3215.postman_collection.json");
});

test("build-collection-v21 escribe JSON v2.1 Consultas/Grabas", () => {
  const dir = mkdtempSync(join(tmpdir(), "team-ai-postman-"));
  try {
    writeFileSync(join(dir, "body.json"), JSON.stringify({ name: "Ada" }), "utf8");
    const spec = {
      id: "3215",
      module: "Customers",
      name: "Customers #3215",
      consultas: [{ name: "Get customer", route: "/api/customers/{{id}}", method: "GET" }],
      grabas: [
        {
          name: "Create customer",
          route: "/api/customers",
          method: "POST",
          bodyFile: "body.json",
        },
      ],
    };
    const specPath = join(dir, "spec.json");
    writeFileSync(specPath, JSON.stringify(spec), "utf8");
    const result = spawnSync(process.execPath, [script, "--spec", specPath, "--outDir", dir], {
      encoding: "utf8",
      windowsHide: true,
    });
    assert.equal(result.status, 0, result.stderr);
    const out = join(dir, "Customers-3215.postman_collection.json");
    const collection = JSON.parse(readFileSync(out, "utf8"));
    assert.match(collection.info.schema, /v2\.1\.0/);
    assert.equal(collection.item[0].name, "Consultas");
    assert.equal(collection.item[1].name, "Grabas");
    assert.equal(collection.item[1].item[0].request.header[0].value, "Bearer {{token}}");
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});
