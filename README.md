# Developer AI Kit (`@team-ai/engineering-kit`)

Kit portable **v1.0.0** para que frontend y backend trabajen con **Claude Code** y **Cursor** el mismo procedimiento: Azure Work Item → OpenSpec → código → verify → security-compliance → commit → PR.

No impone otra arquitectura. No incluye dashboard TL ni motor LLM propio. El auditor de seguridad es la skill existente `security-compliance` (no se reconstruye).

## Requisitos

- Node.js **≥ 20.19.0**
- Git
- OpenSpec CLI (`npm i -g @fission-ai/openspec`) e `openspec init --tools claude,cursor` en el repo de producto
- Skill `security-compliance` en `~/.cursor/skills/security-compliance` (o `TEAM_AI_SECURITY_SKILL`)
- Azure DevOps: PAT local `AZURE_DEVOPS_EXT_PAT` o `AZURE_DEVOPS_PAT` (igual que tl-control), en entorno o `.env` (no Git). Sin PAT, `/work-item` queda `BLOCKED`. MCP `ado-developer` es opcional.

## Instalar en un repo BE/FE

Desde este kit:

```powershell
npm install
npm run build
node dist/cli.js setup --target C:\ruta\al\repo --role backend --hosts claude,cursor --org tu-org --project tu-proyecto
node dist/cli.js doctor --target C:\ruta\al\repo
```

Linux/macOS es el mismo `node dist/cli.js` (sin Bash obligatorio). Wrappers: `scripts/team-ai.ps1`.

Opciones: `--dry-run`. Update: `node dist/cli.js update --target ...`. Uninstall: `node dist/cli.js uninstall --target ...` (solo archivos administrados).

**Si ya lo tenías instalado:** no vuelvas a clonar ni a correr `setup`. En la carpeta del kit: `git pull`, `npm install`, `npm run build`, y después `node dist/cli.js update --target <repo> ...` en backend y frontend. Luego `doctor` y reabrí Cursor o Claude Code en el repo de producto. Guía completa: [docs/guia-devs.html](docs/guia-devs.html#ya-instalado).

Después del setup, el agente ejecuta el CLI con la ruta absoluta del kit (`source.corePath` en `.ai/kit-manifest.json`). El kit **no** se instala como dependencia del repo: no uses `npx team-ai` ni `node_modules/@team-ai/engineering-kit`.

`/work-item` lo ejecuta el CLI con ese PAT (REST GET). El agente no abre `.env` ni pega el token. MCP `@azure-devops/mcp@2.10.0` queda opcional.

## Recorrido mínimo por tarea Azure

En el chat del host (comandos lógicos del kit):

```text
/work-item 3215
/work-propose 3215          → nativo: Claude /opsx:propose · Cursor /opsx-propose
<revisión humana del plan>
/work-apply 3215            → nativo: Claude /opsx:apply · Cursor /opsx-apply
/verify-change 3215
/security-review 3215 --changes
/security-fix 3215          (si hay findings autorizados)
/verify-change 3215 + /security-review 3215
/postman-api 3215           (backend: v3 lint + JSON v2.1 {Modulo}-{id} → Import → File)
/commit-change 3215 --preview
/commit-change 3215
/pr-ready 3215
```

OpenSpec **no** trae `/work-*`. Los aliases reales se listan en `.ai/openspec-commands.json` (doctor). `/opsx:verify` solo si el perfil expandido está instalado.

## Qué requiere acceso real

| Capacidad | Sin acceso |
|---|---|
| Work Items Azure | CLI con PAT local (`AZURE_DEVOPS_EXT_PAT`, igual que tl-control). Sin PAT: `BLOCKED` |
| Skill security-compliance | Gate `NOT_AVAILABLE`; no se finge PASS |
| Host Claude o Cursor | Prueba estructural de archivos; matriz de host queda pendiente |

## Documentación

- [Guía del developer](docs/developer-guide.md)
- [Comandos por host](docs/commands-by-host.md)
- [Azure PAT y MCP](docs/mcp-permissions.md)
- [Fingerprint](contracts/fingerprint.md)
- [Matriz KIT-AC01–AC24](docs/acceptance-matrix.md)
- [ADR](docs/adr/0001-core.md)
