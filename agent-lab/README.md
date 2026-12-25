# Pakpush agent lab

Standalone Claude tool-calling loop for the On-Model → caption → draft flow.

This folder is isolated from the Next.js app. Tools use mock catalog, models, jobs, and captions. Image generation returns a pre-generated dummy URL. `prepare_post_draft` stops at `waiting_for_approval`. The agent never posts.

## Setup

```bash
cd agent-lab
npm install
```

For now the lab uses a mock Claude. Copy `.env.example` to `.env` if needed:

```bash
ANTHROPIC_API_KEY=mock
AGENT_LAB_MOCK_CLAUDE=1
```

That does **not** call Anthropic. A fake key sent to the real API would fail. Later, put a real key in `.env` and set `AGENT_LAB_MOCK_CLAUDE=0`.

## Run

```bash
npm start -- "What clothes do I have?"
npm start -- "Dress Amani in the linen shirt and black trousers, ivory background, then write one caption for Instagram and Facebook"
```

Every request, response, tool call, and tool result is printed.

## Tools

1. `find_catalog_items`
2. `find_model`
3. `find_background`
4. `list_channels`
5. `start_on_model_generation`
6. `get_generation_status`
7. `generate_caption` — one caption for all channels
8. `prepare_post_draft` — waiting for approval, no Buffer call

## Lab flags

- `AGENT_LAB_MOCK_CLAUDE=1` — scripted Claude stand-in, no API call
- `AGENT_LAB_FAIL_TOOL=find_catalog_items` — force a tool error
- `AGENT_LAB_FAIL_JOB=1` — make the mock job fail
