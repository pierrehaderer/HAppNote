# HAppNotes

Application mobile **React Native 0.86** — éditeur de notes **HAppNotes**, déployable sur **Android** et **iOS**.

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
-- Executer pour forcer le clavier virtuel :
     adb shell settings put secure show_ime_with_hard_keyboard 1
- Mise a jour des variables d'environnement
ANDROID_HOME=C:\Users\pierr\AppData\Local\Android\Sdk
PATH=%PATH%:%ANDROID_HOME%\platform-tools:%ANDROID_HOME%\emulator:%ANDROID_HOME%\cmdline-tools\latest\bin

# Initialiser le projet

### Génération du template React Native
cd "d:\projets_perso\happ"
npx @react-native-community/cli@latest init HApp --directory "d:\projets_perso\happ\HAppNote" --pm npm --skip-git-init --package-name com.happ.helloworld --title "HAppNotes"

### Dans le repertoire android creer le fichier 
local.properties : sdk.dir=C:\\Users\\pierr\\AppData\\Local\\Android\\Sdk

### Ajout d'une dependance dans "package.json" pour les tests :
 "devDependencies": {
   "@react-native/jest-preset": "0.86.0",
 }

### Réinstallation des dépendances et tests
npm install
npm test

### Dépendances natives ajoutées (npm)

Certaines fonctionnalités nécessitent des modules avec code natif (Android / iOS). Après leur installation, **reconstruire l'application** (`npm run android` ou `npm run ios`) — un simple rechargement Metro ne suffit pas.

#### Déjà présentes à l'initialisation du template

```sh
npm install react-native-safe-area-context
```

Gestion des zones sûres (encoches, barre de statut).

#### Sauvegarde de fichiers sur le téléphone

Module natif **`DocumentStorage`** (thread I/O dédié) :

- **Android** : `android/app/src/main/java/com/happ/helloworld/DocumentStorageModule.kt`
- **iOS** : `ios/HApp/DocumentStorage.swift`

Les notes sont enregistrées dans `Documents/HAppNotes/` (stockage public Android via MediaStore ; dossier Documents de l'app sur iOS, visible dans l'app Fichiers grâce à `UIFileSharingEnabled`).

#### Internationalisation (langue mémorisée)

```sh
npm install @react-native-async-storage/async-storage
```

Persistance du choix de langue entre les lancements de l'app.

#### Installation groupée (équivalent)

```sh
npm install react-native-safe-area-context @react-native-async-storage/async-storage
```

#### Reconstruction après ajout d'un module natif

**Android** (depuis la racine du projet) :

```sh
npm run android
```

**iOS** (macOS, depuis la racine du projet) :

```sh
cd ios
pod install
cd ..
npm run ios
```

### Commande de build Android
cd "d:\projets_perso\happ\HAppNote\android"
.\gradlew.bat assembleRelease

### Execution
Dans le repertoire android
npm install
npm run android

### Erreur a propos de l'emulator 
executer les commandes 
adb devices
adb -s emulator-5554 emu kill
adb kill-server
C:\Users\pierr\AppData\Local\Android\Sdk\emulator\emulator.exe @Pixel_7 -no-snapshot-load


### Modifications initiales 
App.tsx — Éditeur de notes plein écran avec menu, sauvegarde et configuration.
app.json — displayName : **HAppNotes**
package.json — Nom npm : **HAppNotes**, scripts build Android/iOS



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
