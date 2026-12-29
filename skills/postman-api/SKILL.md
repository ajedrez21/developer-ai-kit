---
name: postman-api
description: Arma requests Postman listas para probar a partir de controllers/endpoints HTTP del Work Item. Use when the user invokes /postman-api, after /work-apply on backend APIs, or when asked to create Postman collections from controllers.
disable-model-invocation: true
---

# /postman-api `<id>`

Arma (o actualiza) requests Postman **solo** de los endpoints HTTP que esta tarea tocó. Quedan listas para pegarle al backend local o al environment del team.

## Precondiciones

- Repo backend con controllers, Minimal APIs o equivalente HTTP en el diff vs base (o en el plan OpenSpec del id).
- Si no hay endpoints en el cambio: informá y salí. No inventes APIs.

## Pasos

1. **Inventario.** Del diff de la tarea extraé cada acción HTTP: método, ruta completa, auth (anónimo vs Bearer), DTO de body, path/query params, códigos de respuesta que declare el código. Citá archivo/símbolo. Convención .NET: `[Route]`, `[HttpGet|Post|Put|Patch|Delete]`, `[AllowAnonymous]`, `[FromBody]`, `[FromQuery]`. Minimal APIs: `MapGet/MapPost/...`.
2. **CLI Postman.** Si `postman` no está en PATH, instalalo (`npm i -g postman-cli` o skill **postman:cli-install**). En la raíz del repo: `postman status`; si falta `.postman/`, `postman init --json` (no pide login).
3. **Colección.** Preferí CLI (`postman collection -h`, `postman request`) sobre YAML a mano. Destino: `postman/collections/wi-<id>-<slug>/` (una carpeta por recurso si hay varios controllers). Si ya existe el mismo método+ruta, actualizá; no dupliques.
4. **Cada request**
   - URL: `{{baseUrl}}` + ruta real del controller (`{{baseUrl}}/api/customers/{{id}}`).
   - Header `Authorization: Bearer {{token}}` salvo que el endpoint sea anónimo.
   - `Content-Type: application/json` si hay body.
   - Body de ejemplo desde el DTO: nombres de campos reales, valores de muestra, **sin** secretos ni PII real.
   - Path/query como variables (`{{id}}`), no hardcode de IDs de prod.
   - Test mínimo `pm.test` del status que declare el controller (típico 200/201/204). No inventes aserciones de negocio.
5. **Environment.** `postman/environments/local.environment.yaml` con `baseUrl` (host/puerto de `Properties/launchSettings.json` o el que ya use el team) y `token` vacío o `secret: true` **sin value**. El developer pega el token en la app Postman desde NWEB DEV, no en el chat ni en Git.
6. **Validar archivos.** `postman collection lint <colección>`. Si el CLI no está, revisá el YAML contra **postman:collection-schema-v3**.
7. **Informe.** Listá `METHOD path` creados/actualizados, cómo correr (`postman collection run <path>` o abrir la carpeta en Postman Desktop) y recordá: backend levantado, `{{token}}` en el environment, captura de evidencia (metodología 3.1).
8. **Workspace del team.** Push / publicar a la colección compartida **solo** si el developer lo pide explícitamente y `postman` está logueado. No pises requests ajenas. Si no hay login, dejá los archivos locales e indicá importar esa colección al workspace del equipo (no *My Workspace*).

## Request mínima (si escribís YAML)

```yaml
$kind: http-request
name: Get customer
order: 1000
method: GET
url: "{{baseUrl}}/api/customers/{{id}}"
headers:
  - key: Authorization
    value: "Bearer {{token}}"
pathVariables:
  - key: id
    value: "{{id}}"
scripts:
  - type: afterResponse
    language: text/javascript
    code: |
      pm.test("status 2xx", function () {
        pm.response.to.have.status(200);
      });
```

## No

- No pongas tokens, connection strings ni PII en YAML/JSON/chat.
- No crees requests de endpoints que esta tarea no tocó.
- No reemplaces colecciones enteras del team.
- No marques el Work Item Done ni asumas que la request ya se ejecutó: armar ≠ probar.
