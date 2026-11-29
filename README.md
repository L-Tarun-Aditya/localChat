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
3. **An Expo account** — EAS uses this account to build the Android app in Expo's cloud.
4. **An Android phone** — used to install and test the cloud-built APK. Android Studio is optional and is only needed if you want to use an Android emulator. The laptop does not need Android Studio, Android SDK, or a JDK to build through EAS.

The app uses `llama.rn`, a native library. It cannot run in Expo Go; it needs an Android development build or a standalone APK. EAS compiles those builds in Expo's cloud. An iOS build requires macOS and Xcode only if you later choose to build for iOS.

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

## Build the Android development app in Expo's cloud

EAS compiles the native Android app on Expo's build servers. The laptop is used to run commands and, during development, the Metro JavaScript server. The phone is used to install and test the compiled app. Neither the laptop nor the phone compiles the native app.

From `sahaya/`, sign in to Expo and request a development build:

```bash
npx eas-cli@latest login
npx eas-cli@latest build --platform android --profile development
```

When the cloud build finishes, open the build link on the Android phone and install the APK. Android may ask you to allow installation from that source. The `development` profile creates an app with Expo's development client included.

To serve the JavaScript app from the laptop during development, keep the phone and laptop on the same Wi-Fi network. Start Metro from `sahaya/`:

```bash
npx expo start --dev-client
```

Open Sahaya's development menu on the phone and connect to the laptop's Metro server. This connection serves JavaScript while you develop; it does not compile the Android app. You can also install and test the cloud-built development APK on an Android emulator, if one is available.

## Build a standalone APK in Expo's cloud

For a version that does not need Metro or a laptop while running, ask EAS to create a standalone APK with the `preview` profile:

```bash
npx eas-cli@latest build --platform android --profile preview
```

When EAS finishes, open the build link on the phone and install the APK. The phone needs an internet connection to download a model the first time. After a model is installed, local chat can run without Metro or internet access.

## Download and switch local models

The app currently has these code-configured GGUF model candidates:

| Model | Approximate download size |
| --- | ---: |
| Samastam Instruct v1, Q4_K_S | 1.47 GB |
| Gemma 3 1B Instruct, Q4_K_M | 806 MB |
| Qwen3 1.7B, Q4_K_M | 1.11 GB |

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

For development, keep Metro running on the laptop and put the phone and laptop on the same network. Some networks block devices from connecting to each other. A standalone APK built with EAS's `preview` profile does not use Metro.

### A native dependency changed

Request a new EAS development build after changes to native dependencies or native Expo configuration:

```bash
npx eas-cli@latest build --platform android --profile development
```

## Privacy and network behavior

Local model inference and conversation storage are on the phone. No API key is needed for local inference. Internet is used to install dependencies, build the app, and download a model. The optional online-provider configuration is separate from local inference and may require a server proxy; do not put API secrets in the mobile app.
