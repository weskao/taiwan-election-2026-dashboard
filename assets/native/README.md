# Native icon exports

This repository is a Vue/Vite PWA, not a native application. These resources are not included in the web bundle. To integrate them later:

- Android: copy the contents of `android/res/` into `app/src/main/res/` after checking conflicts. In AndroidManifest.xml set `android:icon="@mipmap/ic_launcher"` and `android:roundIcon="@mipmap/ic_launcher_round"`. API 26+ uses adaptive foreground/background. Android 13+ themed monochrome icon is not provided.
- iOS: import `ios/AppIcon.appiconset` into the native target's `Assets.xcassets`, select AppIcon in target settings and verify/archive in Xcode. Older targets may require individual sizes.

Run `make icons ICON_SOURCE=/path/master.png` to regenerate. Native resources use PNG, not WebP. Physical-device installation has not been verified.
