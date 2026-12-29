# Community Resource Finder Platform
 
Website for a MVP (with the posibility to expand it) of an application to can translate a voice message into text and can set an implementation plan using comunitary resources of an specific zone to help unhoused people with AI models background.
 
## Problem Context
 
A volunteer hands out breakfast to unhoused neighbors along their usual route. Along the way, they meet someone who agrees to get help looking into the causes of their homelessness.
 
The volunteer opens the app on their phone, records what the person describes about their situation in natural language, and the app helps both of them identify the most relevant community resources in the area, putting together a concrete action plan with references, in a conversation lasting no more than 5 minutes.
 
## Scope of the MVP
 
**In scope:**
 
- A single pilot zone/city (no multi-city support in the MVP, though the data model is prepared to scale to that).
- Audio recording, transcription, and generation of an action plan with up to 2 follow-up questions per conversation.
- A management panel for the Product Owner to add and edit community resources without engineering involvement.
- A simple access-code gate, with no user registration or authentication.

**Out of scope (for now):** 
- Native app (handled as a web app instead).
- Persistence of audio, transcripts, or conversation history.
- Multi-language support beyond Spanish and English.
- Multi-city / true multi-tenancy.
- Vector-based semantic search (the MVP's data volume doesn't justify it).

## Key design decisions
 
- **No conversation content on the backend.** No audio, transcript, or chat history is persisted, given that the app handles personal disclosures from a vulnerable population (mental health, addiction, violence, etc.). The history of an ongoing conversation lives in frontend state and is resent in full with each request. The only thing the backend keeps per conversation is which follow-up questions have been used: a random id and a number, valid for an hour.
- **Follow-up limit enforced server-side.** Each plan comes with a signed `conversation_token` tied to the session, and every follow-up question must include it. The backend counts the question before calling Claude, and gives it back if the call fails. The limit doesn't depend on the history the client sends, so it can't be bypassed by leaving that history out.
- **No vector DB for the MVP.** A zone's resource list (tens to a couple hundred entries) fits entirely in the model's context. Adding `pgvector` is a future option if volume grows.
- **Structured model output, not free text.** The action plan is generated as JSON (resource, address, phone, hours, next step) to be rendered as cards in the chat, not as paragraphs.
- **Access code validated server-side.** This isn't a personal-data privacy mechanism, but a cost-control one: it keeps the paid AI API calls from being left open to anyone.
- **Rate limits on the paid endpoints.** The access code decides who can call the API; rate limits bound how often. Each client IP has a per-minute limit, and each endpoint has a daily cap shared by all users. The counters are stored in PostgreSQL, so they survive restarts and are shared by all server processes, without adding a service such as Redis.
- **Transcription and plan generation run on different providers.** The Anthropic API doesn't transcribe audio; the speech-to-text step is handled by the OpenAI API (Whisper / gpt-4o-mini-transcribe), and the reasoning over community resources by the Anthropic API (Claude).

## Architecture
 
```
React app (volunteer)
        │
        ▼
Django + DRF backend  (orchestrates the flow, stores no conversation content)
   │            │            │
   ▼            ▼            ▼
STT (Whisper)  PostgreSQL   Claude (Anthropic)
               (resources      (text + context
                by zone,          → plan)
               rate limits,
               follow-ups)
               ▲
               │
        Django Admin
   (Product Owner manages resources)
```
 
The backend exposes three endpoints to the frontend; calls to OpenAI and Anthropic are server-to-server, never made directly from the client.
 
### Endpoints
 
| Method | Route | Purpose | Per IP | Daily (all users) |
|---|---|---|---|---|
| `POST` | `/api/session/` | Validates the access code and returns a short-lived session token | — | — |
| `POST` | `/api/queries/` | Receives the audio, orchestrates transcription + plan generation, returns both in a single response with a `conversation_token` | 10/min | 10 |
| `POST` | `/api/messages/` | Receives a follow-up question (text) + conversation history + `conversation_token`, returns the response | 20/min | 10 |

A request over either limit gets `429 Too Many Requests` with a `Retry-After` header. The daily cap is counted separately for each endpoint over a rolling 24 hours, and is deliberately low for the MVP. Change the rates in `backend/config/settings.py` (`DEFAULT_THROTTLE_RATES`).

`/api/messages/` also returns:

- `403 Forbidden` when the conversation has used its 2 follow-up questions.
- `409 Conflict` when the `conversation_token` is invalid, expired, or belongs to another session. The volunteer has to record a new message.

## Technologies
 
**Frontend**
- React + TypeScript
- Vite as the bundler (Next.js was ruled out: no need for SSR/SEO in an internal tool with only a few screens)
- Tailwind CSS
- Mobile-only design
- **pnpm** as the package manager
**Backend**
- Django + Django REST Framework
- Django Admin for the `Category` and `Resource` CRUD (Product Owner management, without building a custom panel)
- PostgreSQL (native `ArrayField`/`JSONField` support, built-in full-text search, and a direct path to `pgvector` if the project scales)
**AI**
- OpenAI API (Whisper / gpt-4o-mini-transcribe) for audio transcription
- Anthropic API (Claude) for resource matching and action plan generation
**Hosting**
- Vercel for the frontend and Railway for the backend
 
## Getting started
 
```bash
# Frontend
cd frontend
pnpm install
pnpm dev
 
# Backend
cd backend
python -m venv venv
source venv/bin/activate
pip install -r requirements.txt
python manage.py migrate   # also creates the cache table used by the rate and follow-up limits
python manage.py runserver
```

To reset the rate limit counters (run from `backend/`; this also resets the follow-up limit of ongoing conversations):

```bash
python manage.py shell -c "from django.core.cache import cache; cache.clear()"
```

## Deployment notes

- Run `python manage.py migrate` on every deploy. Without the cache table, `/api/queries/` and `/api/messages/` return 500.
- The per-IP limit takes the last entry of `X-Forwarded-For` as the client IP (`NUM_PROXIES = 1`). Confirm on the deployed service that this is the real client address; if it is a proxy's, unrelated users share a limit.
 