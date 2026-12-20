# DEMON – CYBER BK (Ultra Advanced Foundation)

A phone-first Expo Android assistant project with a futuristic command center.

## Included and implemented
- Home dashboard and chat UI
- Local fallback assistant responses (transparent; not a hosted LLM)
- Optional OpenAI-compatible Chat Completions endpoint configuration
- API key stored using Android SecureStore
- Android text-to-speech with rate/pitch controls (actual voice gender depends on installed Android TTS voices)
- Missions: Study, Gaming, Work, Focus, Research, Coding, Night, Morning
- Persistent local chat history, notes and task list
- App/link shortcuts
- System document picker (selection metadata only)
- Defensive cyber-safety guidance
- Chat export to clipboard and local data clear controls
- GitHub Actions workflow to build a debug/release APK

## Important limitations
This is a substantial working foundation, not a finished autonomous Jarvis-like product.
- Speech recognition, wake word and background microphone are not included.
- Camera vision and OCR are not included.
- Document content extraction is not included; picker currently lists metadata.
- App shortcuts open links; Android may ask which app to use.
- Some Android settings and global media controls are protected and are not controlled here.
- AI requires your own compatible endpoint and API key. Provider usage may cost money.
- The app does not secretly record, monitor, or control the phone.

## Build APK on GitHub using Android phone
1. Create a public or private repository.
2. Upload **all files and folders inside this project**, including the hidden `.github` folder. Do not upload the ZIP as a single file.
3. Commit to `main`.
4. Open **Actions**. If prompted, enable workflows.
5. Run **Build DEMON Android APK**.
6. Wait for the workflow to finish. Open the successful run and download `demon-debug-apk` or `demon-release-apk` from Artifacts.

The workflow builds a debug APK and a release APK. The release APK is unsigned; for personal testing use the debug APK. For Play Store or trusted distribution, configure signing securely.

## Local development
- Node.js 20+
- `npm install`
- `npx expo-doctor`
- `npx expo prebuild --platform android`
- `cd android && ./gradlew assembleDebug`

## Security
Never commit API keys, signing keys, or passwords. The API key field is stored locally in Android SecureStore, but requests go directly to the configured provider endpoint. Use a trusted provider and review its privacy/retention policy.
