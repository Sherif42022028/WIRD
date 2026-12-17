# WIRD | وِرد — Backend API Documentation

Base Prefix: `/api/v1`  
Interactive OpenAPI / Swagger UI: `/api/docs`  
Raw OpenAPI JSON: `/api/docs.json`

## Standard Response Envelope

### Success
```json
{
  "success": true,
  "data": {},
  "meta": {
    "timestamp": "2026-12-14T21:00:00.000Z"
  }
}
```

### Error
```json
{
  "success": false,
  "error": {
    "code": "ERROR_CODE",
    "message": "Safe human-readable error description"
  },
  "meta": {
    "timestamp": "2026-12-14T21:00:00.000Z"
  }
}
```

## Phase 01 Active Endpoints

| Method | Path | Description |
| --- | --- | --- |
| `GET` | `/api/v1/health` | Returns API health, uptime, and PostgreSQL connection status (`connected`, `disconnected`, or `unconfigured`). |
| `GET` | `/api/v1/status/integrations` | Reports readiness of external backend integrations (e.g., Quran Foundation credentials) without exposing secrets. |
| `GET` | `/api/docs` | Swagger UI interactive documentation. |
| `GET` | `/api/docs.json` | OpenAPI 3.0.3 JSON specification. |

## Architected Route Namespaces (Scheduled Phases)

Requests to future-phase namespaces return HTTP `501` (`MODULE_SCHEDULED_FOR_LATER_PHASE`) rather than mock data:

- `/api/v1/quran/*` — Phase 03 (Quran Foundation)
- `/api/v1/azkar/*` — Phase 04 (Azkar & Tasbeeh)
- `/api/v1/audio/*` — Phase 05 (Audio & Tafsir)
- `/api/v1/prayer/*` — Phase 06 (Prayer & Worship)
- `/api/v1/user/*` and `/api/v1/auth/*` — Phase 07 (Backend & Admin)
