# ChopChat

A responsive, dependency-free front-end prototype for messaging, calls, dating, and short-video discovery.

## Run locally

From this directory, run:

```sh
python3 -m http.server 8000
```

Then open `http://localhost:8000`.

The interface uses fictional profiles and locally bundled portrait/scene illustrations, so it works without third-party image or font services.

## Mobile install

ChopChat is installable as a PWA on Android and iPhone/iOS:

- **Android:** open the site in Chrome, then choose **Install app** or **Add to Home screen**.
- **iPhone:** open the site in Safari, tap **Share**, then choose **Add to Home Screen**.

The app includes standalone display, offline caching, safe-area support, and dedicated mobile icons.

## GitHub Pages

Pushes to `main` automatically publish the PWA through `.github/workflows/pages.yml`. In the repository settings, choose **Pages > Source: GitHub Actions** for the first deployment.

## Twilio call server

GitHub Pages is static and cannot hold Twilio credentials. Run the API server on a Node host:

```sh
npm install
TWILIO_ACCOUNT_SID=... TWILIO_AUTH_TOKEN=... TWILIO_PHONE_NUMBER=+1... TWILIO_WEBHOOK_BASE_URL=https://your-host.example npm start
```

The server provides `POST /api/call` and `/api/twiml`. Calls require consent in the UI and never spoof caller ID. The recipient sees the configured Twilio phone number.

## Prototype limits

This is a UI demo only. It does not provide email authentication, persistent messages, live audio/video, media uploads, or Signal-style end-to-end encryption. Those require a production backend and reviewed cryptographic/media integrations. Dating should be limited to adults (18+). The fake-call feature only previews an obviously fictional company name and reserved example number inside the app; it does not place calls, mask caller ID, or impersonate real companies.
