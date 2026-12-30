---
name: postman-api
description: Arma colección Postman v3 (lint) y el JSON Collection v2.1 importable en Desktop, en paridad con el WI comparable del repo. Use when the user invokes /postman-api, after /work-apply on backend APIs, or when asked to create Postman collections from controllers.
disable-model-invocation: true
---

# /postman-api `<id>`

Dejá **los mismos artefactos que el WI comparable del repo** (patrón NWebCore WI 6900): carpeta Collection **v3** con lint en 0 errors **y** un JSON Collection **v2.1** para Import → File en Postman Desktop. Sin Postman REST API, sin `postman login`, sin push al cloud salvo pedido explícito.

## Precondiciones

- Repo backend con controllers, Minimal APIs o equivalente HTTP en el diff vs base (o en el plan OpenSpec del id).
- Si no hay endpoints en el cambio: informá y salí. No inventes APIs.

## Convención comparable WI (obligatoria)

Antes de crear archivos, buscá en `postman/collections/` un WI ya entregado del mismo estilo (mismo bounded context, mismo tipo de contrato, o el más reciente).

Patrón canónico: `postman/collections/wi-6900-be-implement-existing-contract-api-promotions/`

Ese comparable define la forma del entregable. El nuevo WI **no** puede quedar solo en v3 + lint (fallo de WI 6852 hasta el arreglo manual).

Copiá esta forma:

| Artefacto | Dónde | Para qué |
|---|---|---|
| Carpeta v3 | `Consultas/`, `Grabas/`, `*.request.yaml` | `postman collection lint` y `postman collection run` local |
| JSON v2.1 | `{NombreModulo}-{id}.postman_collection.json` en la **misma** carpeta | Import → File en Postman Desktop / workspace del team |
| Script | `export-v21.mjs` (si el comparable lo tiene) + opcional `_assets/bodies/*.json` | Regenerar el JSON si cambian rutas/DTO |

`NombreModulo` = recurso del controller (`Promotions`, `PromotionScheme`, …), no el slug del WI. Ejemplos: `Promotions-6900.postman_collection.json`, `PromotionScheme-6852.postman_collection.json`.

Estructura del JSON (igual que 6900):

- `info.schema` = `https://schema.getpostman.com/json/collection/v2.1.0/collection.json`
- `info.name` legible (`Promotions #6900 (NWebCore)`)
- Carpetas `Consultas` / `Grabas` (o las del comparable)
- URL `{{baseUrl}}` + ruta real; header `Authorization: Bearer {{token}}` salvo anónimo
- Body raw JSON alineado a los DTO del controller (campos reales, valores de muestra, **sin** secretos ni PII)
- Test `pm.test("status 2xx", …)` con el status que declare el código (típico 200)

Si el comparable **no** existe (repo sin `postman/collections/wi-*`), igual entregá v3 + JSON v2.1 con esta forma. No degradés a “solo YAML”.

## Pasos

1. **Inventario.** Del diff de la tarea extraé cada acción HTTP: método, ruta completa, auth (Bearer salvo `[AllowAnonymous]` / anónimo), DTO de body, path/query params, códigos de respuesta que declare el código. Citá archivo/símbolo (controller o `MapGet`/`MapPost`/…). Convención .NET: `[Route]`, `[HttpGet|Post|Put|Patch|Delete]`, `[AllowAnonymous]`, `[FromBody]`, `[FromQuery]`.

2. **Comparable.** Abrí el WI comparable (arriba). Reutilizá carpetas, naming, headers, tests y script de export. No inventes otra convención.

3. **Colección v3.** Destino: `postman/collections/wi-<id>-<slug>/`. Preferí CLI (`postman collection`, `postman request`) sobre YAML a mano. Una carpeta por recurso si hay varios controllers. Si ya existe el mismo método+ruta, actualizá; no dupliques.
   - URL: `{{baseUrl}}` + ruta real.
   - Header `Authorization: Bearer {{token}}` salvo anónimo; `Content-Type: application/json` si hay body.
   - Body de ejemplo desde el DTO. Path/query como variables (`{{id}}`).
   - Test mínimo `pm.test` del status declarado. No inventes aserciones de negocio.

4. **Lint v3.** `postman collection lint <colección>`. Debe quedar **0 errors**. Si `postman` no está en PATH, instalalo (`npm i -g postman-cli` o skill **postman:cli-install**) y reintentá. Si el CLI no está, revisá el YAML contra **postman:collection-schema-v3** y dejalo explícito en el informe; no sustituye el JSON v2.1.

5. **JSON v2.1 (obligatorio).** En la misma carpeta, generá `{NombreModulo}-{id}.postman_collection.json` (schema v2.1, forma del comparable). **Un** archivo importable; no una carpeta.
   - Generación: copiá/adaptá `templates/postman/build-collection-v21.mjs` del kit (`source.corePath` en `.ai/kit-manifest.json`) **o** el `export-v21.mjs` del comparable. Si el comparable usa `export-v21.mjs`, el nuevo WI debe tener script equivalente (adaptado a sus endpoints) o invocar el del kit con `--module` / `--out` apuntando a `{NombreModulo}-{id}.postman_collection.json`.
   - Bodies: `_assets/bodies/*.json` alineados a los DTO (como 6900). Con pocos endpoints podés embeber el JSON.
   - Regenerá el JSON si cambian rutas/DTO. El YAML v3 y el JSON v2.1 tienen que listar los **mismos** endpoints.
   - **Prohibido** indicarle al developer "importá la carpeta v3". Desktop no la reconoce (`Error while importing: format not recognized`).

6. **Environment.** No commitees tokens. El developer usa el **environment compartido del team** (`baseUrl`, `token`). Token: lo pega en la app Postman (NWEB DEV), nunca en Git ni en el chat.
   - Opcional local (gitignored): `postman/environments/local.environment.yaml` con `baseUrl` desde `Properties/launchSettings.json` y `token` vacío/secret **sin value**.

7. **Validar.**
   - v3: lint 0 errors (paso 4).
   - v2.1: `info.schema` v2.1, `item[]` Consultas/Grabas, un `request` por endpoint del inventario, Bearer `{{token}}`, bodies = DTO.

8. **Git.** Verificá (o agregá, **idempotente**) en el `.gitignore` del backend:

   ```gitignore
   # Postman local (importar *.postman_collection.json en Desktop; evidencia en workspace del team)
   .postman/
   postman/
   ```

   `setup`/`update` del kit también lo escribe. Si las líneas ya están, no dupliques. Si el repo **ya versiona** `postman/collections/` (tracked, como NWebCore 6900), no destrackees esas rutas; seguí la práctica del repo. Si `postman/` está ignorado, no lo fuerces al PR. En ambos casos el JSON v2.1 tiene que existir en disco.

9. **Informe.** Pegá el bloque fijo de abajo, con rutas reales. No pidas `postman login`, `postman init` ni `workspace push` salvo pedido explícito.

## Informe al developer (copiá este bloque)

```
Colección lista (paridad comparable WI).

v3: <ruta postman/collections/wi-<id>-<slug>/>
    lint: postman collection lint <esa ruta>  →  0 errors

JSON v2.1 (Import Desktop): <ruta absoluta o relativa de {NombreModulo}-{id}.postman_collection.json>
Schema: Collection v2.1 (https://schema.getpostman.com/json/collection/v2.1.0/collection.json)
Script: <ruta export-v21.mjs o build-collection-v21.mjs, o "JSON escrito directo">

Pasos Import (Desktop) — no importes la carpeta v3:
1. Backend local levantado (mismo host/puerto que {{baseUrl}}; mismo patrón que colecciones existentes).
2. Postman Desktop → workspace del team (ej. "NWEB API Team's Workspace"), no My Workspace.
3. Import → File → elegir el .postman_collection.json de arriba.
4. Seleccionar el environment compartido del team (baseUrl, token). Token: pegalo en la app (NWEB DEV); nunca en Git ni en el chat.
5. Send en 1 consulta + 1 graba. Capturá evidencia 3.1 (endpoint, status, payload).

No importes carpetas v3 (.request.yaml / .postman/): Desktop da "format not recognized".
No se publicó nada al cloud (salvo que lo hayas pedido).
```

## Ejemplo mínimo — ítem Collection v2.1

```json
{
  "info": {
    "name": "WI 3215 Customers",
    "schema": "https://schema.getpostman.com/json/collection/v2.1.0/collection.json"
  },
  "item": [
    {
      "name": "Consultas",
      "item": [
        {
          "name": "Get customer",
          "request": {
            "method": "GET",
            "header": [
              { "key": "Authorization", "value": "Bearer {{token}}" }
            ],
            "url": "{{baseUrl}}/api/customers/{{id}}"
          },
          "event": [
            {
              "listen": "test",
              "script": {
                "type": "text/javascript",
                "exec": [
                  "pm.test(\"status 2xx\", function () {",
                  "  pm.response.to.have.status(200);",
                  "});"
                ]
              }
            }
          ]
        }
      ]
    },
    {
      "name": "Grabas",
      "item": [
        {
          "name": "Create customer",
          "request": {
            "method": "POST",
            "header": [
              { "key": "Authorization", "value": "Bearer {{token}}" },
              { "key": "Content-Type", "value": "application/json" }
            ],
            "body": {
              "mode": "raw",
              "raw": "{\n  \"name\": \"Ada Lovelace\",\n  \"email\": \"ada@example.com\"\n}",
              "options": { "raw": { "language": "json" } }
            },
            "url": "{{baseUrl}}/api/customers"
          },
          "event": [
            {
              "listen": "test",
              "script": {
                "type": "text/javascript",
                "exec": [
                  "pm.test(\"status 2xx\", function () {",
                  "  pm.response.to.have.status(200);",
                  "});"
                ]
              }
            }
          ]
        }
      ]
    }
  ]
}
```

## CLI Postman

- Instalar: `npm i -g postman-cli` para `postman collection lint` / `run` (carpeta v3).
- **No** exijas `postman init`, `postman login` ni `workspace push` en el flujo estándar.
- Fuera de alcance: Postman REST API, `POSTMAN_API_KEY`, `postman-publish`, push automático al workspace. Publicar al cloud **solo** si el developer lo pide explícitamente.

## No

- No pongas tokens, connection strings ni PII en JSON/YAML/chat.
- No crees requests de endpoints que esta tarea no tocó.
- No entregues solo v3 + lint: el JSON `{NombreModulo}-{id}.postman_collection.json` es obligatorio.
- No reemplaces colecciones enteras del team ni pidas importar carpetas v3.
- No marques el Work Item Done ni asumas que la request ya se ejecutó: armar ≠ probar.
- No commitees tokens. No destrackees `postman/` si el repo ya lo versiona.
