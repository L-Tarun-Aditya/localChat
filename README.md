# localchat (`with-internet` branch)

localchat is an Expo and React Native bilingual assistant (English and Kannada) powered by Google's live **Gemini** models. All local/on-device GGUF model code (`llama.rn`, model downloads, local inference) has been removed on this branch.

It supports two ways to connect:

1. **Direct Internet (Phone has Wi-Fi / Mobile Data)** — the phone app calls the Gemini REST API directly.
2. **USB Laptop Proxy (Phone has NO internet, connected via USB to a laptop that HAS internet)** — the phone sends requests over the USB cable via `adb reverse` to a lightweight proxy running on the laptop, which calls Gemini using the laptop's internet and returns the streamed response back to the phone.

---

## 1. Add your Gemini API key

Open `sahaya/.env` (created from `sahaya/.env.example`, already gitignored) and paste your API key from [Google AI Studio](https://aistudio.google.com/apikey):

```env
# Used by the laptop USB proxy (gemini_proxy.js)
GEMINI_API_KEY=your_key_here

# Optional: Used by the phone app directly when the phone has internet
EXPO_PUBLIC_GEMINI_API_KEY=your_key_here

GEMINI_MODEL=gemini-2.5-flash
EXPO_PUBLIC_GEMINI_MODEL=gemini-2.5-flash
EXPO_PUBLIC_GEMINI_PROXY_URL=http://127.0.0.1:8787
EXPO_PUBLIC_GEMINI_MODE=auto
```

You can also paste or update the API key, model (`gemini-2.5-flash`, `gemini-2.5-pro`, `gemini-2.0-flash`), and connection mode directly inside the **Settings** screen on the phone.

---

## 2. Run Phone WITHOUT Internet (USB -> Laptop -> Gemini)

1. Turn **off** Wi-Fi and Mobile Data on your Android phone (Airplane Mode works too).
2. Enable **USB Debugging** on the phone and plug it into your laptop via USB.
3. Make sure your laptop has internet and `GEMINI_API_KEY` is pasted in `sahaya/.env`.
4. From `sahaya/`, run:

```bash
npm run usb-proxy
```

This runs:
- `adb reverse tcp:8787 tcp:8787` (tunnels `http://127.0.0.1:8787` on the phone over USB to port `8787` on your laptop)
- `node gemini_proxy.js` (receives chat requests over USB, calls Google's live Gemini API, and streams the answer back over USB)

Open localchat on the phone and chat normally — all responses will route over USB through your laptop.

---

## 3. Run Phone WITH Internet (Standalone, no laptop needed)

1. Put your key in `EXPO_PUBLIC_GEMINI_API_KEY` inside `sahaya/.env` before building/starting Expo, **or** paste your API key inside **Settings -> Gemini Connection** on the phone.
2. With `EXPO_PUBLIC_GEMINI_MODE=auto` (default), if the USB proxy is not running, the app automatically uses the direct Gemini API over the phone's internet.

---

## 4. Development & Verification

Run from `sahaya/`:

```bash
npm ci
npm run typecheck
npm test -- --runInBand
npx expo start
```

Because `llama.rn` has been removed, the app can run in Expo Go or be built as a lightweight APK with EAS:

```bash
npx eas-cli@latest build --platform android --profile preview
```
