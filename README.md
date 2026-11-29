# Sahaya

Sahaya is an Expo and React Native mobile app for private, on-device conversations in English and Kannada. It runs small GGUF language models on the phone through `llama.rn` and `llama.cpp`. After a model has been downloaded, local chat can run without an internet connection.

This project is a working college demo. The model selector is intended for testing different local models; it does not download models itself.

## What's in this repository

- `sahaya/` — the Expo mobile app.
- `docs/` — project decisions and development notes.
- `ui_reference/` and `here are the PNGs/` — UI reference material.

Run app commands from the `sahaya/` directory.

## Requirements

You need the following software on a new computer:

1. **Git** — [install Git](https://git-scm.com/downloads) to download the project source.
2. **Node.js and npm** — install Node.js from [nodejs.org](https://nodejs.org/en/download/). Use Node.js 22.13 or newer in the 22.x line, or Node.js 24.3 or newer. npm is included with Node.js. The project uses a lockfile, so install packages with `npm ci`.
3. **Android Studio** — [install Android Studio](https://developer.android.com/studio) to compile and install the Android app locally. During setup, install the Android SDK, Android SDK Platform-Tools, and an Android emulator image, or prepare a physical Android phone with USB debugging enabled. Expo's [Android environment setup guide](https://docs.expo.dev/get-started/set-up-your-environment/?platform=android) has the installation steps.
4. **Java Development Kit (JDK)** — React Native recommends [JDK 17](https://reactnative.dev/docs/set-up-your-environment#jdk). Android Studio's bundled runtime is usually sufficient; if Gradle cannot find Java, configure `JAVA_HOME` to point to that JDK.

The app uses `llama.rn`, a native library. It cannot run in Expo Go; it needs an Android development build or a standalone APK. An iOS build requires macOS and Xcode.

## Get the source

Install Git and clone the GitHub repository:

```bash
git clone https://github.com/L-Tarun-Aditya/localChat.git
cd localChat
```

The model-agnostic work is on the `model-agnostic-development` branch. GitHub only receives committed changes; uncommitted files on the original computer will not be included by a push. Before changing computers, commit the work you want to transfer and push the branch:

```bash
git status
git add <files-to-transfer>
git commit -m "Describe the changes"
git push -u origin model-agnostic-development
```

Then fetch and switch to the published branch on the new computer:

```bash
git fetch origin
git switch model-agnostic-development
```

If Git reports that the branch does not exist, it has not been published to GitHub yet. Push it from the computer where the branch exists before continuing.

## Install JavaScript dependencies

Move into the app directory and install the exact dependency versions from the lockfile:

```bash
cd sahaya
npm ci
```

Do not use Expo Go for this app. The native `llama.rn` runtime must be compiled into the app.

## Build and run on Android

### With an Android emulator

1. Open Android Studio and create or start an Android emulator.
2. From `sahaya/`, build the native app, install it on the running emulator, and start the Metro development server:

   ```bash
   npx expo run:android
   ```

The first build can take several minutes because Gradle downloads and compiles native dependencies. Keep the development server running while using this development build.

### With a physical Android phone

1. Enable **Developer options** and **USB debugging** on the phone.
2. Connect it to the computer with a USB cable and approve the debugging prompt on the phone.
3. Check that Android can see the device:

   ```bash
   adb devices
   ```

4. From `sahaya/`, run:

   ```bash
   npx expo run:android
   ```

For wireless development, connect the phone and computer to the same Wi-Fi network. The phone must be able to reach the computer running Metro.

After the first native build, you can start Metro separately with:

```bash
npx expo start --dev-client
```

Open the installed Sahaya development app to connect to Metro. This development workflow needs the computer and Metro connection. It is not the offline standalone-app workflow.

## Build an APK that does not need Metro

To install and run the app without a computer or Metro server, build a standalone APK. This repository has an EAS `preview` profile configured to produce an Android APK.

1. Create or sign in to an Expo account.
2. From `sahaya/`, log in and start the preview build:

   ```bash
   npx eas-cli@latest login
   npx eas-cli@latest build --platform android --profile preview
   ```

3. When EAS finishes, download the APK from the build page and install it on the phone. Android may ask you to allow installation from that source.

The initial native build requires an internet connection. After installing the APK, download a model to the phone while online. Once the model is installed, local chat does not need Metro or internet access.

## Download and switch local models

The app currently has these code-configured GGUF model candidates:

| Model | Approximate download size |
| --- | ---: |
| Samastam Instruct v1, Q4_K_S | 1.47 GB |
| Gemma 3 270M Instruct, Q8_0 | 292 MB |
| Qwen3 0.6B, Q8_0 | 639 MB |

Model files are downloaded to the phone, one model at a time. The first-run onboarding flow downloads the recommended Samastam model. To try a different candidate later, open **Settings**, go to the model section, and open model management. Download the model there. In chat, use the model dropdown to switch between installed models. The dropdown indicates which model is active, which installed models can be activated, and which models still need to be downloaded. Remove a model from model management before downloading another if you need to free device storage.

The model list, download URLs, and model-specific prompt and sampling settings are defined in `sahaya/src/services/models/ModelRegistry.ts`. To add or change a candidate, update the registry and its generation profile.

## Useful development commands

Run these commands from `sahaya/`:

```bash
npm run typecheck
npm test -- --runInBand
npx expo start --dev-client
```

To build and install the native Android development app, use `npx expo run:android` as described above.

## Troubleshooting

### `adb devices` shows no phone

Check the USB cable, approve the phone's debugging prompt, and make sure Android SDK Platform-Tools are installed. Run `adb devices` again.

### The app says the model is not installed

The model file is stored on the phone and is not included in the source checkout or APK. Connect to the internet and download a model from onboarding or model management.

### The phone cannot connect to Metro

For development, keep Metro running and put the phone and computer on the same network. Some networks block devices from connecting to each other. A standalone APK built with the `preview` profile does not use Metro.

### A native dependency changed

Rebuild the development app after changes to native dependencies or native Expo configuration:

```bash
npx expo run:android
```

## Privacy and network behavior

Local model inference and conversation storage are on the phone. No API key is needed for local inference. Internet is used to install dependencies, build the app, and download a model. The optional online-provider configuration is separate from local inference and may require a server proxy; do not put API secrets in the mobile app.
