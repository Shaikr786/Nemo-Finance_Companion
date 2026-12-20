# Nemo — Personal Finance Companion

Nemo is a React Native and Expo Android prototype for understanding monthly cash flow, managing expenses and savings goals, and asking a friendly finance companion questions about figures saved in the app.

## Try the Android app

[**Download or install the latest Android APK from the Build Artifact**](https://expo.dev/accounts/shaik_r/projects/nemo-finance-companion/builds/daea6351-5861-4bf4-904e-272a0f9dfddd)

or 

[**Download APK file directly**](https://drive.google.com/file/d/1jcDoECJ_w2xT2FG9hZ4EPW0IyvxrUpv6/view?usp=sharing)


Open the link on an Android device and follow Expo's install instructions. This is a standalone preview build; it does not need the development server running.

## What you can explore

- Create a local profile and complete manual or voice-assisted onboarding.
- Review income, expense, savings, debt, goals, and challenges in a guided setup.
- Import a text-based PDF statement, review and edit suggested transactions, then add them to Activity.
- See estimated and recorded figures on the dashboard, with a breakdown of how the available balance is calculated.
- Add, edit, and remove income and expenses; filter activity by direction, period, and category.
- Set monthly and category budgets, track savings goals, and enable device reminders.
- Ask Nemo questions grounded in the financial information saved in the app; revisit local conversation history.
- Switch between light and dark appearance.

## Watch the Demo
[**Presentation Video**](https://www.youtube.com/watch?v=UU-iTowmVkI)

The above link helps you provide a walk-through of the entire application.


## Tech stack

- React Native 0.79 and Expo SDK 53
- JavaScript
- AsyncStorage for on-device persistence
- Expo Document Picker and FileSystem for selecting and reading PDFs
- `fflate` for supported compressed PDF streams
- Expo Speech Recognition for voice transcription
- Expo Notifications for local reminders
- Expo Crypto for local password hashing

## Run the project locally

Requirements: Node.js, npm, Android Studio with an Android SDK/emulator, and a compatible Android development environment.

```powershell
git clone https://github.com/Shaikr786/Nemo-Finance_Companion.git
cd Nemo-Finance_Companion
npm install
npx expo run:android
```

For an already-installed development client, start Metro with:

```powershell
npx expo start --dev-client
```

For an installable preview APK, this project uses the `preview` profile:

```powershell
npx eas-cli build --platform android --profile preview
```

The EAS project ID in `app.json` belongs to the published demo. If you fork this repository and want to build under your own Expo account, sign in and link your own EAS project first:

```powershell
npx eas-cli login
npx eas-cli init
```

`eas init` updates the local Expo project link. Keep the published demo APK link above if you only want to install and try the existing build.

## How Nemo works

The app calculates balances and summaries from the profile estimates and transactions saved on the device. Nemo's current replies use local intent matching and finance calculations; this prototype does not call a hosted generative AI model or a bank API. Voice is used to transcribe and review input before it is applied.

The statement reader handles a limited set of text-based PDF layouts. It is not OCR, bank-connected, or guaranteed to classify every statement correctly. Review all extracted entries before importing them.

## Data and prototype limits

- Accounts, profile data, transactions, goals, reminders, and chats are stored locally on the device. There is no cloud database, server authentication, or cross-device sync.
- Do not enter real financial credentials or sensitive financial records in this demo.
- The local sign-in flow demonstrates the product journey; it is not production authentication.
- Local reminders depend on Android notification permissions and device settings.
- Nemo is a budgeting prototype, not financial, tax, or investment advice.

## Project layout

```text
App.js                 Main React Native screens and interactions
src/financial.js       Finance calculations and local question handling
src/statementParser.js Text-based PDF extraction and transaction suggestions
assets/                Nemo character artwork
android/               Android native project files
app.json               Expo app configuration
eas.json               Development, preview APK, and production build profiles
```

## License

No license has been added yet. All rights remain with the author until a license is selected.
