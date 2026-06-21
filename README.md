# HApp Hello World

Application mobile **React Native 0.86** déployable sur **Android** et **iOS**.

## Prérequis

# Verification de la présence des outils
Composant	État
Node.js - OK — v24.13.1
npm - OK — 11.8.0
Java - résent — Java 25 (Oracle), mais JAVA_HOME non défini
Android Studio - Non détecté
Android SDK - Absent (%LOCALAPPDATA%\Android\Sdk introuvable)
ANDROID_HOME - Non défini
android/local.properties - Absent (c’est ce qui a provoqué l’erreur Gradle)

=> Actions
- Installer nodejs et npm (A documenter la prochaine fois)
- Installer java 17
- Configurer JAVA_HOME et PATH
- Installer android studio
- Executer une premiere fois android studio et creer un projet vide

- Dans android studio, installer android SDK
-- Menu File → Settings → Languages & Frameworks → Android SDK
-- Onglet SDK Platforms → cochez Show Package Details
--- Installez Android 16 (API 36) ou la plateforme correspondant au SDK 36
-- Onglet SDK Tools → cochez Show Package Details
--- Android SDK Build-Tools → version 36.0.0
--- Android SDK Command-line Tools (latest)
--- NDK (Side by side) → version 27.1.12297006
--- Android SDK Platform-Tools

- Dans android studio, Create device
-- Device (A droite de la fenetre android studio)
-- Model Pixel 7
-- API 36
-- Choisir une image dans la liste
-- Tester le lancement du device

- Mise a jour des variables d'environnement
ANDROID_HOME=C:\Users\pierr\AppData\Local\Android\Sdk
PATH=%PATH%:%ANDROID_HOME%\platform-tools:%ANDROID_HOME%\emulator:%ANDROID_HOME%\cmdline-tools\latest\bin

# Initialiser le projet

### Génération du template React Native
cd "d:\projets_perso\happ"
npx @react-native-community/cli@latest init HApp --directory "d:\projets_perso\happ\HAppHelloWorld" --pm npm --skip-git-init --package-name com.happ.helloworld --title "HApp Hello World"

### Dans le repertoire android creer le fichier 
local.properties : sdk.dir=C:\\Users\\pierr\\AppData\\Local\\Android\\Sdk

### Ajout d'une dependance dans "package.json" pour les tests :
 "devDependencies": {
   "@react-native/jest-preset": "0.86.0",
 }

### Réinstallation des dépendances et tests
npm install
npm test

### Commande de build Android
cd "d:\projets_perso\happ\HAppHelloWorld\android"
.\gradlew.bat assembleRelease

### Execution
Dans le repertoire android
npm run android

### Erreur a propos de l'emulator 
executer les commandes 
adb devices
adb -s emulator-5554 emu kill
adb kill-server
C:\Users\pierr\AppData\Local\Android\Sdk\emulator\emulator.exe @Pixel_7 -no-snapshot-load


### Modifications initiales 
App.tsx - Remplacement de l’écran template (NewAppScreen) par un écran Hello World centré, avec support du mode sombre
app.json - displayName passé à "HApp Hello World"
package.json - Nom corrigé (HAppHelloWorld), suppression de @react-native/new-app-screen, ajout de @react-native/jest-preset, ajout des scripts build:android:apk, build:android:aab, build:ios



## Produire les livrables
-- FIXME Pas encore teste ...

### Android — APK (installation directe)

```sh
npm run build:android:apk
```

L'APK release est généré ici :

```
android/app/build/outputs/apk/release/app-release.apk
```

### Android — AAB (Google Play Store)

```sh
npm run build:android:aab
```

Le bundle est généré ici :

```
android/app/build/outputs/bundle/release/app-release.aab
```

> Les builds release Android utilisent pour l'instant la keystore de debug. Avant une publication en production, configurez une keystore de release dans `android/app/build.gradle`.

### iOS — Archive (App Store / TestFlight)

Sur macOS, après `pod install` :

```sh
npm run build:ios
```

Puis exportez l'archive depuis Xcode (**Product → Archive**) ou avec `xcodebuild -exportArchive`. L'archive est créée dans `ios/build/HApp.xcarchive`.
