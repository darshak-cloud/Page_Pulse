# Page Pulse

Page Pulse is a small URL audit tool built for the Digital Heroes SDE task.

## What it does

- Accepts a URL from the frontend.
- Fetches the page on the backend.
- Returns a JSON report with:
  - HTTP status
  - response time
  - page title
  - meta description
  - H1 count
  - images missing alt text
  - approximate word count
- Handles invalid URLs, timeouts, and non-HTML responses with a clean error message.

## Setup

1. Install Node.js 18 or newer.
2. Run `npm install` if you want a lockfile generated locally, then:
3. Start the app with:

```bash
npm start
```

4. Open `http://localhost:3000`.

## API contract

### `POST /api/audit`

Request body:

```json
{ "url": "https://example.com" }
```

Success response:

```json
{
  "ok": true,
  "report": {
    "url": "https://example.com/",
    "httpStatus": 200,
    "responseTimeMs": 123,
    "title": "Example Domain",
    "metaDescription": "",
    "h1Count": 1,
    "missingAltImages": 0,
    "approximateWordCount": 23
  }
}
```

Failure response:

```json
{
  "ok": false,
  "error": "Invalid URL"
}
```

Common failure cases:

- `400` invalid URL, blank URL, unsupported protocol
- `415` non-HTML response
- `504` timeout
- `500` unexpected server error

## Tests

Run:

```bash
npm test
```

The tests cover:

- happy-path HTML parsing
- empty HTML failure
- non-HTML content-type failure

## Design decisions

1. **Dependency-free server** - I used Node's built-in `http` module instead of a framework so the task is easy to run, inspect, and grade without extra setup.
2. **Separate parsing logic** - I kept the HTML parsing helpers in `src/report.js` so the backend endpoint stays thin and the parsing can be tested directly.
3. **Graceful error mapping** - I convert input, timeout, and content-type problems into predictable HTTP statuses so the frontend can show useful feedback instead of crashing.

## AI usage note

I used AI to help brainstorm the structure, tighten the error-handling strategy, and draft the README outline. I then rewrote the implementation and tests myself, adjusted the parsing logic to match the task brief, and verified the code paths by reasoning through the responses and failure modes.

## Live Link

[Live site](https://page-pulse-h83h.onrender.com/)

## Credit line

The footer in the app includes the required live-build credit:

**Built for Digital Heroes Training Task**
