# Native icon exports

Election Watch currently ships a Vue/Vite PWA, not a native Android/iOS application. Native resources are outside public/ and do not affect the web build.

Android: copy android/res into app/src/main/res in a native target, preserving unrelated resources. Set android:icon="@mipmap/ic_launcher" and android:roundIcon="@mipmap/ic_launcher_round". A single xxxhdpi 192px legacy/round pair and 432px adaptive foreground allow Android to scale to other densities; API 26+ uses the adaptive XML and separate background color. Android 13+ themed monochrome is not supplied. Android launcher, round and adaptive foreground are WebP (transparent WebP requires API 18+). The extensionless Android XML references are unchanged. The iOS AppIcon remains PNG.

iOS: copy ios/AppIcon.appiconset into Assets.xcassets and select AppIcon in target settings. The universal 1024px RGB PNG is opaque; older targets may require expanded sizes.

Regenerate all exports using make icons ICON_SOURCE=/path/icon.webp. Native compilation, launcher mask review and physical installation remain unverified.
