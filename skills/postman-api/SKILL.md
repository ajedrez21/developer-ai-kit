---
name: postman-api
description: Arma un archivo Collection v2.1 (.postman_collection.json) de los endpoints HTTP del Work Item para Import → File en Postman Desktop. Use when the user invokes /postman-api, after /work-apply on backend APIs, or when asked to create Postman collections from controllers.
disable-model-invocation: true
---

# /postman-api `<id>`

Dejá listo **un solo archivo** Collection **v2.1** para que el developer lo importe **una vez** en Postman Desktop (workspace del team). Sin Postman REST API, sin `postman login`, sin push al cloud.

## Precondiciones

- Repo backend con controllers, Minimal APIs o equivalente HTTP en el diff vs base (o en el plan OpenSpec del id).
- Si no hay endpoints en el cambio: informá y salí. No inventes APIs.

## Pasos

1. **Inventario.** Del diff de la tarea extraé cada acción HTTP: método, ruta completa, auth (Bearer salvo `[AllowAnonymous]` / anónimo), DTO de body, path/query params, códigos de respuesta que declare el código. Citá archivo/símbolo (controller o `MapGet`/`MapPost`/…). Convención .NET: `[Route]`, `[HttpGet|Post|Put|Patch|Delete]`, `[AllowAnonymous]`, `[FromBody]`, `[FromQuery]`.

2. **Entregable obligatorio — JSON v2.1.** Generá **un** archivo importable por Postman Desktop (no una carpeta):
   - Ruta: `postman/collections/wi-<id>-<slug>/wi-<id>.postman_collection.json` (nombre legible opcional: `Promotions-<id>.postman_collection.json`).
   - Schema: `https://schema.getpostman.com/json/collection/v2.1.0/collection.json`.
   - Estructura: `info` + `item[]` con subcarpetas lógicas (Consultas / Grabas, o por controller).
   - Por request: método real (POST/GET/…), URL `{{baseUrl}}/...`, header `Authorization: Bearer {{token}}` salvo anónimo, `Content-Type: application/json` si hay body, body raw JSON con campos del DTO (sin secretos ni PII), test mínimo `pm.test("status 2xx", …)` con el status que declare el código (típico 200).

3. **Generación.** Preferí el script reutilizable del kit cuando haya muchos endpoints: copiá/adaptá `templates/postman/build-collection-v21.mjs` (`source.corePath` en `.ai/kit-manifest.json`). Armá el JSON desde la lista de endpoints + archivos `bodies/*.json`. Con pocos endpoints podés escribir el JSON directo desde los DTO. Regeneralo si cambian rutas/DTO.
   - Opcional: carpeta Collection v3 (`.request.yaml`) + CLI **solo** para `postman collection run` local.
   - **Prohibido** indicarle al developer "importá la carpeta v3". Desktop no la reconoce (`Error while importing: format not recognized`).

4. **Environment.** No commitees tokens. El developer usa el **environment compartido del team** (`baseUrl`, `token`). Token: lo pega en la app Postman (NWEB DEV), nunca en Git ni en el chat.
   - Opcional local (gitignored): `postman/environments/local.environment.yaml` con `baseUrl` desde `Properties/launchSettings.json` y `token` vacío/secret **sin value**.

5. **Validar.** El archivo tiene `info.schema` v2.1, `item[]` y un `request` por endpoint del inventario. No hace falta CLI ni API key.

6. **Git.** Verificá (o agregá, **idempotente**) en el `.gitignore` del backend:

   ```gitignore
   # Postman local (importar *.postman_collection.json en Desktop; evidencia en workspace del team)
   .postman/
   postman/
   ```

   `setup`/`update` del kit también lo escribe. Si las líneas ya están, no dupliques. `postman/` y `.postman/` **no van al PR**; la evidencia vive en el workspace Postman del team después del import.

7. **Informe.** Pegá el bloque fijo de abajo, con la ruta real del JSON. No pidas `postman login`, `postman init` ni `workspace push`.

## Informe al developer (copiá este bloque)

```
Colección lista para importar (una vez) en Postman Desktop.

Archivo: <ruta absoluta o relativa del .postman_collection.json>
Schema: Collection v2.1 (https://schema.getpostman.com/json/collection/v2.1.0/collection.json)

Pasos:
1. Backend local levantado (mismo host/puerto que {{baseUrl}}; mismo patrón que colecciones existentes, ej. Ingest).
2. Postman Desktop → workspace del team (ej. "NWEB API Team's Workspace"), no My Workspace.
3. Import → File → elegir el .postman_collection.json de arriba.
4. Seleccionar el environment compartido del team (baseUrl, token). Token: pegalo en la app (NWEB DEV); nunca en Git ni en el chat.
5. Send en 1 consulta + 1 graba. Capturá evidencia 3.1 (endpoint, status, payload).

No importes carpetas v3 (.request.yaml / .postman/): Desktop da "format not recognized".
postman/ no va al PR (gitignore).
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

## CLI Postman (opcional)

- Instalar: `npm i -g postman-cli` **solo** si vas a correr `postman collection run` en local (carpeta v3).
- **No** exijas `postman init`, `postman login` ni `workspace push` en el flujo estándar.
- Fuera de alcance: Postman REST API, `POSTMAN_API_KEY`, `postman-publish`, push automático al workspace.

## No

- No pongas tokens, connection strings ni PII en JSON/YAML/chat.
- No crees requests de endpoints que esta tarea no tocó.
- No reemplaces colecciones enteras del team ni pidas importar carpetas v3.
- No marques el Work Item Done ni asumas que la request ya se ejecutó: armar ≠ probar.
- No commitees `postman/` ni `.postman/`.
