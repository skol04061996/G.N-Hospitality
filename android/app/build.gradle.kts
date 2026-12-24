plugins {
    id("com.android.application")
    id("org.jetbrains.kotlin.android")
}

android {
    namespace = "com.gnhospitality.attendance"
    compileSdk = 34

    defaultConfig {
        applicationId = "com.gnhospitality.attendance"
        minSdk = 24
        targetSdk = 34
        versionCode = 12
        versionName = "1.1.1-beta"
    }

    val keystorePath = System.getenv("ANDROID_KEYSTORE_PATH")
    val keystorePass = System.getenv("ANDROID_KEYSTORE_PASS")
    val keyAliasName = System.getenv("ANDROID_KEY_ALIAS")
    val keyPass = System.getenv("ANDROID_KEY_PASS")
    val hasReleaseSigning = !keystorePath.isNullOrBlank() &&
        !keystorePass.isNullOrBlank() &&
        !keyAliasName.isNullOrBlank() &&
        !keyPass.isNullOrBlank()
    val isCi = System.getenv("CI") == "true"

    signingConfigs {
        if (hasReleaseSigning) {
            create("release") {
                storeFile = file(keystorePath!!)
                storePassword = keystorePass
                keyAlias = keyAliasName
                keyPassword = keyPass
                storeType = "PKCS12"
            }
        }
    }

    buildTypes {
        release {
            isMinifyEnabled = false
            signingConfig = if (hasReleaseSigning) {
                signingConfigs.getByName("release")
            } else if (isCi) {
                throw GradleException("Missing release signing environment variables in CI.")
            } else {
                signingConfigs.getByName("debug")
            }
        }
    }

    compileOptions {
        sourceCompatibility = JavaVersion.VERSION_17
        targetCompatibility = JavaVersion.VERSION_17
    }

    kotlinOptions {
        jvmTarget = "17"
    }
}

dependencies {
    implementation("androidx.core:core-ktx:1.13.1")
    implementation("androidx.appcompat:appcompat:1.7.0")
}
