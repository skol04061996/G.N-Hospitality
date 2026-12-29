package com.gnhospitality.attendance

import android.Manifest
import android.annotation.SuppressLint
import android.content.ActivityNotFoundException
import android.content.ContentValues
import android.content.Context
import android.content.Intent
import android.content.pm.PackageManager
import android.graphics.Color
import android.net.ConnectivityManager
import android.net.NetworkCapabilities
import android.net.Uri
import android.os.Build
import android.os.Bundle
import android.os.Environment
import android.print.PrintAttributes
import android.print.PrintManager
import android.provider.MediaStore
import android.util.Base64
import android.view.View
import android.view.ViewGroup
import android.webkit.CookieManager
import android.webkit.GeolocationPermissions
import android.webkit.JavascriptInterface
import android.webkit.ValueCallback
import android.webkit.WebChromeClient
import android.webkit.WebResourceError
import android.webkit.WebResourceRequest
import android.webkit.WebSettings
import android.webkit.WebView
import android.webkit.WebViewClient
import android.widget.LinearLayout
import android.widget.Toast
import androidx.activity.OnBackPressedCallback
import androidx.activity.result.contract.ActivityResultContracts
import androidx.appcompat.app.AppCompatActivity
import androidx.core.content.ContextCompat
import androidx.core.view.ViewCompat
import androidx.core.view.WindowCompat
import androidx.core.view.WindowInsetsCompat
import java.io.File
import java.io.FileOutputStream

class MainActivity : AppCompatActivity() {

    companion object {
        private const val APP_URL = "https://skol04061996.github.io/G.N-Hospitality/attendance.html?admin=1"
        private const val ALLOWED_HOST = "skol04061996.github.io"
        private val ALLOWED_HOSTS = setOf("skol04061996.github.io")
        private const val MAX_DOWNLOAD_BYTES = 20 * 1024 * 1024
        private val ALLOWED_EXTS = setOf("csv", "json", "png", "jpg", "jpeg", "webp", "pdf", "txt")
    }

    private lateinit var webView: WebView
    private var hasLoadedApp = false
    private var filePathCallback: ValueCallback<Array<Uri>>? = null
    private var pendingGeoOrigin: String? = null
    private var pendingGeoCallback: GeolocationPermissions.Callback? = null

    private val locationPermissionLauncher = registerForActivityResult(
        ActivityResultContracts.RequestMultiplePermissions()
    ) { grants ->
        val granted = grants[Manifest.permission.ACCESS_FINE_LOCATION] == true ||
            grants[Manifest.permission.ACCESS_COARSE_LOCATION] == true
        pendingGeoCallback?.invoke(pendingGeoOrigin, granted, false)
        pendingGeoOrigin = null
        pendingGeoCallback = null
    }

    private val fileChooserLauncher = registerForActivityResult(
        ActivityResultContracts.StartActivityForResult()
    ) { result ->
        val callback = filePathCallback ?: return@registerForActivityResult
        filePathCallback = null
        val uris = WebChromeClient.FileChooserParams.parseResult(result.resultCode, result.data)
        callback.onReceiveValue(uris)
    }

    @SuppressLint("SetJavaScriptEnabled")
    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)

        WindowCompat.setDecorFitsSystemWindows(window, false)
        @Suppress("DEPRECATION")
        window.statusBarColor = Color.parseColor("#2B59E8")
        @Suppress("DEPRECATION")
        window.navigationBarColor = Color.parseColor("#F5F6F8")
        WindowCompat.getInsetsController(window, window.decorView).apply {
            isAppearanceLightStatusBars = false
            isAppearanceLightNavigationBars = true
        }

        val rootLayout = LinearLayout(this).apply {
            orientation = LinearLayout.VERTICAL
            layoutParams = ViewGroup.LayoutParams(
                ViewGroup.LayoutParams.MATCH_PARENT,
                ViewGroup.LayoutParams.MATCH_PARENT
            )
            setBackgroundColor(Color.parseColor("#F5F6F8"))
        }

        val statusSpacer = View(this).apply {
            layoutParams = LinearLayout.LayoutParams(LinearLayout.LayoutParams.MATCH_PARENT, 0)
            setBackgroundColor(Color.parseColor("#2B59E8"))
        }

        webView = WebView(this).apply {
            layoutParams = LinearLayout.LayoutParams(
                LinearLayout.LayoutParams.MATCH_PARENT,
                0,
                1f
            )
            setBackgroundColor(Color.parseColor("#F5F6F8"))
        }

        val bottomSpacer = View(this).apply {
            layoutParams = LinearLayout.LayoutParams(LinearLayout.LayoutParams.MATCH_PARENT, 0)
            setBackgroundColor(Color.parseColor("#F5F6F8"))
        }

        rootLayout.addView(statusSpacer)
        rootLayout.addView(webView)
        rootLayout.addView(bottomSpacer)

        ViewCompat.setOnApplyWindowInsetsListener(rootLayout) { view, windowInsets ->
            val sysBars = windowInsets.getInsets(
                WindowInsetsCompat.Type.systemBars() or WindowInsetsCompat.Type.displayCutout()
            )
            val bottomAll = windowInsets.getInsets(
                WindowInsetsCompat.Type.systemBars() or WindowInsetsCompat.Type.ime()
            )
            statusSpacer.layoutParams = LinearLayout.LayoutParams(
                LinearLayout.LayoutParams.MATCH_PARENT,
                sysBars.top
            )
            bottomSpacer.layoutParams = LinearLayout.LayoutParams(
                LinearLayout.LayoutParams.MATCH_PARENT,
                bottomAll.bottom
            )
            view.setPadding(sysBars.left, 0, sysBars.right, 0)
            WindowInsetsCompat.CONSUMED
        }

        setContentView(rootLayout)

        CookieManager.getInstance().apply {
            setAcceptCookie(true)
        }

        webView.settings.apply {
            javaScriptEnabled = true
            domStorageEnabled = true
            useWideViewPort = true
            loadWithOverviewMode = true
            builtInZoomControls = false
            displayZoomControls = false
            setSupportZoom(false)
            textZoom = 100
            allowFileAccess = false
            allowContentAccess = true
            setGeolocationEnabled(true)
            mediaPlaybackRequiresUserGesture = true
            cacheMode = if (isNetworkAvailable()) {
                WebSettings.LOAD_DEFAULT
            } else {
                WebSettings.LOAD_CACHE_ELSE_NETWORK
            }
        }

        webView.addJavascriptInterface(AndroidBridge(), "AndroidBridge")

        webView.webChromeClient = object : WebChromeClient() {
            override fun onGeolocationPermissionsShowPrompt(
                origin: String?,
                callback: GeolocationPermissions.Callback?
            ) {
                val parsedOrigin = origin?.let { Uri.parse(it) }
                if (callback == null || parsedOrigin == null || parsedOrigin.scheme != "https" || parsedOrigin.host !in ALLOWED_HOSTS) {
                    callback?.invoke(origin, false, false)
                    return
                }
                val fineGranted = ContextCompat.checkSelfPermission(
                    this@MainActivity,
                    Manifest.permission.ACCESS_FINE_LOCATION
                ) == PackageManager.PERMISSION_GRANTED
                val coarseGranted = ContextCompat.checkSelfPermission(
                    this@MainActivity,
                    Manifest.permission.ACCESS_COARSE_LOCATION
                ) == PackageManager.PERMISSION_GRANTED
                if (fineGranted || coarseGranted) {
                    callback.invoke(origin, true, false)
                } else {
                    pendingGeoCallback?.invoke(pendingGeoOrigin, false, false)
                    pendingGeoOrigin = origin
                    pendingGeoCallback = callback
                    locationPermissionLauncher.launch(
                        arrayOf(
                            Manifest.permission.ACCESS_FINE_LOCATION,
                            Manifest.permission.ACCESS_COARSE_LOCATION
                        )
                    )
                }
            }

            override fun onShowFileChooser(
                view: WebView?,
                callback: ValueCallback<Array<Uri>>?,
                params: FileChooserParams?
            ): Boolean {
                filePathCallback?.onReceiveValue(null)
                filePathCallback = callback
                return try {
                    val intent = params?.createIntent() ?: Intent(Intent.ACTION_GET_CONTENT).apply {
                        addCategory(Intent.CATEGORY_OPENABLE)
                        type = "*/*"
                    }
                    fileChooserLauncher.launch(intent)
                    true
                } catch (_: Exception) {
                    filePathCallback = null
                    false
                }
            }
        }

        webView.webViewClient = object : WebViewClient() {
            override fun shouldOverrideUrlLoading(
                view: WebView?,
                request: WebResourceRequest?
            ): Boolean {
                val url = request?.url ?: return false
                val host = url.host.orEmpty()
                val path = url.path.orEmpty()
                val isAppUrl = url.scheme == "https" && (
                    host == ALLOWED_HOST ||
                    (host == "skol04061996.github.io" && (path == "/G.N-Hospitality" || path.startsWith("/G.N-Hospitality/")))
                )
                if (isAppUrl) {
                    return false
                }
                return try {
                    startActivity(Intent(Intent.ACTION_VIEW, url))
                    true
                } catch (_: ActivityNotFoundException) {
                    true
                }
            }

            override fun onPageFinished(view: WebView?, url: String?) {
                super.onPageFinished(view, url)
                val parsed = url?.let { Uri.parse(it) }
                if (parsed?.scheme == "https" && parsed.host in ALLOWED_HOSTS) {
                    hasLoadedApp = true
                }
                injectAndroidHooks(view)
                CookieManager.getInstance().flush()
            }

            override fun onReceivedError(
                view: WebView?,
                request: WebResourceRequest?,
                error: WebResourceError?
            ) {
                super.onReceivedError(view, request, error)
                val code = error?.errorCode ?: 0
                val isConnectErr = code == WebViewClient.ERROR_HOST_LOOKUP ||
                    code == WebViewClient.ERROR_CONNECT ||
                    code == WebViewClient.ERROR_TIMEOUT ||
                    code == WebViewClient.ERROR_FAILED_SSL_HANDSHAKE
                if (request?.isForMainFrame == true && !hasLoadedApp && !isNetworkAvailable() && isConnectErr) {
                    val html = """
                        <!DOCTYPE html>
                        <html><head><meta name="viewport" content="width=device-width,initial-scale=1">
                        <style>
                          body{font-family:Inter,system-ui,sans-serif;background:#f5f6f8;color:#14171c;display:flex;align-items:center;justify-content:center;min-height:100vh;margin:0;padding:20px;box-sizing:border-box}
                          .card{background:#fff;border:1px solid #e2e5ea;border-radius:16px;padding:26px;max-width:380px;text-align:center;box-shadow:0 8px 24px rgba(16,24,40,.06)}
                          h2{margin:0 0 8px;color:#2b59e8}
                          p{font-size:14px;color:#5d6573;line-height:1.5;margin:0 0 18px}
                          button{background:#2b59e8;color:#fff;border:0;border-radius:10px;padding:12px 22px;font-size:15px;font-weight:650;cursor:pointer}
                          @media (prefers-color-scheme: dark){
                            body{background:#0f1115;color:#e9ecf1}
                            .card{background:#171a20;border-color:#2a2f39;box-shadow:none}
                            h2{color:#6d8ff5}
                            p{color:#a2aab7}
                            button{background:#6d8ff5;color:#0b0d12}
                          }
                        </style></head>
                        <body><div class="card">
                          <h2>No Internet Yet</h2>
                          <p>Connect to internet once so GN Admin caches Cloud 9 &amp; Navras for offline use.</p>
                          <button onclick="location.replace('$APP_URL')">Retry Now</button>
                        </div></body></html>
                    """.trimIndent()
                    view?.loadDataWithBaseURL(APP_URL, html, "text/html", "UTF-8", null)
                }
            }
        }

        webView.setDownloadListener { url, _, contentDisposition, mimeType, _ ->
            if (url.startsWith("data:")) {
                val guessedName = guessFilename(contentDisposition, mimeType)
                saveDataUrlToDownloads(url, guessedName, mimeType)
            } else {
                try {
                    startActivity(Intent(Intent.ACTION_VIEW, Uri.parse(url)))
                } catch (_: ActivityNotFoundException) {}
            }
        }

        onBackPressedDispatcher.addCallback(this, object : OnBackPressedCallback(true) {
            override fun handleOnBackPressed() {
                if (webView.canGoBack()) {
                    webView.goBack()
                } else {
                    isEnabled = false
                    onBackPressedDispatcher.onBackPressed()
                }
            }
        })

        if (savedInstanceState != null) {
            webView.restoreState(savedInstanceState)
        } else {
            webView.loadUrl(APP_URL)
        }
    }

    override fun onSaveInstanceState(outState: Bundle) {
        super.onSaveInstanceState(outState)
        webView.saveState(outState)
    }

    override fun onPause() {
        super.onPause()
        CookieManager.getInstance().flush()
    }

    private fun isNetworkAvailable(): Boolean {
        val cm = getSystemService(Context.CONNECTIVITY_SERVICE) as ConnectivityManager
        val network = cm.activeNetwork ?: return false
        val caps = cm.getNetworkCapabilities(network) ?: return false
        return caps.hasCapability(NetworkCapabilities.NET_CAPABILITY_INTERNET)
    }

    private fun injectAndroidHooks(view: WebView?) {
        val js = """
            (function(){
              if (window.__gnAndroidHooked || !window.AndroidBridge) return;
              window.__gnAndroidHooked = true;
              const blobMap = new Map();
              const origCreate = URL.createObjectURL.bind(URL);
              const origRevoke = URL.revokeObjectURL.bind(URL);
              URL.createObjectURL = function(obj){
                const u = origCreate(obj);
                try { if (obj instanceof Blob) blobMap.set(u, obj); } catch(_){}
                return u;
              };
              URL.revokeObjectURL = function(u){
                setTimeout(function(){ blobMap.delete(u); origRevoke(u); }, 10000);
              };
              function saveBlobOrUrl(href, name){
                const cleanName = name || 'gn-attendance-export';
                if (blobMap.has(href)) {
                  const blob = blobMap.get(href);
                  const reader = new FileReader();
                  reader.onloadend = function(){
                    window.AndroidBridge.saveFile(String(reader.result || ''), cleanName, blob.type || 'application/octet-stream');
                  };
                  reader.readAsDataURL(blob);
                  return true;
                }
                if (href.startsWith('data:')) {
                  window.AndroidBridge.saveFile(href, cleanName, 'application/octet-stream');
                  return true;
                }
                if (href.startsWith('blob:')) {
                  fetch(href).then(function(r){ return r.blob(); }).then(function(blob){
                    const reader = new FileReader();
                    reader.onloadend = function(){
                      window.AndroidBridge.saveFile(String(reader.result || ''), cleanName, blob.type || 'application/octet-stream');
                    };
                    reader.readAsDataURL(blob);
                  }).catch(function(){});
                  return true;
                }
                return false;
              }
              window.print = function(){
                window.AndroidBridge.printPage();
              };
              document.addEventListener('click', function(e){
                const a = e.target && e.target.closest ? e.target.closest('a[download]') : null;
                if (!a) return;
                const href = a.getAttribute('href') || a.href || '';
                const name = a.getAttribute('download') || 'gn-attendance-export';
                if (saveBlobOrUrl(href, name)) e.preventDefault();
              }, true);
              const origClick = HTMLAnchorElement.prototype.click;
              HTMLAnchorElement.prototype.click = function(){
                const href = this.getAttribute('href') || this.href || '';
                const name = this.getAttribute('download') || '';
                if (name && saveBlobOrUrl(href, name)) return;
                return origClick.apply(this, arguments);
              };
              if (typeof updateInstallButtonUI === 'function') updateInstallButtonUI();
            })();
        """.trimIndent()
        view?.evaluateJavascript(js, null)
    }

    private fun guessFilename(disposition: String?, mimeType: String?): String {
        if (!disposition.isNullOrBlank()) {
            val match = Regex("filename\\*?=(?:UTF-8'')?\"?([^\";]+)\"?").find(disposition)
            if (match != null) return match.groupValues[1]
        }
        val ext = when {
            mimeType?.contains("csv") == true -> "csv"
            mimeType?.contains("json") == true -> "json"
            mimeType?.contains("png") == true -> "png"
            else -> "bin"
        }
        return "GN_Attendance_${System.currentTimeMillis()}.$ext"
    }

    private fun saveDataUrlToDownloads(dataUrl: String, filename: String, fallbackMime: String?) {
        try {
            val commaIdx = dataUrl.indexOf(',')
            if (commaIdx <= 0) return
            val meta = dataUrl.substring(0, commaIdx)
            val payload = dataUrl.substring(commaIdx + 1)
            if (payload.length > ((MAX_DOWNLOAD_BYTES * 4L) / 3L) + 1024L) {
                throw IllegalArgumentException("File exceeds 20 MB limit")
            }
            val mime = Regex("^data:([^;,]+)").find(meta)?.groupValues?.get(1)
                ?: fallbackMime
                ?: "application/octet-stream"
            val bytes = Base64.decode(payload, Base64.DEFAULT)
            if (bytes.size > MAX_DOWNLOAD_BYTES) {
                throw IllegalArgumentException("File exceeds 20 MB limit")
            }
            val cleaned = filename.replace(Regex("[^a-zA-Z0-9._-]"), "_").trimStart('.', '_')
            val safeBase = if (cleaned.isBlank()) "GN_Attendance_${System.currentTimeMillis()}.bin" else cleaned
            val ext = safeBase.substringAfterLast('.', "").lowercase()
            if (ext !in ALLOWED_EXTS) {
                throw IllegalArgumentException("Unsupported download file type: .$ext")
            }
            val safeName = safeBase

            if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.Q) {
                val values = ContentValues().apply {
                    put(MediaStore.Downloads.DISPLAY_NAME, safeName)
                    put(MediaStore.Downloads.MIME_TYPE, mime)
                    put(MediaStore.Downloads.RELATIVE_PATH, Environment.DIRECTORY_DOWNLOADS)
                    put(MediaStore.Downloads.IS_PENDING, 1)
                }
                val uri = contentResolver.insert(MediaStore.Downloads.EXTERNAL_CONTENT_URI, values)
                    ?: throw IllegalStateException("MediaStore insert failed")
                val outStream = contentResolver.openOutputStream(uri)
                    ?: run {
                        contentResolver.delete(uri, null, null)
                        throw IllegalStateException("Could not open output stream")
                    }
                outStream.use { it.write(bytes) }
                values.clear()
                values.put(MediaStore.Downloads.IS_PENDING, 0)
                contentResolver.update(uri, values, null, null)
            } else {
                @Suppress("DEPRECATION")
                val dir = Environment.getExternalStoragePublicDirectory(Environment.DIRECTORY_DOWNLOADS)
                dir.mkdirs()
                FileOutputStream(File(dir, safeName)).use { it.write(bytes) }
            }
            runOnUiThread {
                Toast.makeText(this, "Saved to Downloads: $safeName", Toast.LENGTH_LONG).show()
            }
        } catch (e: Exception) {
            runOnUiThread {
                Toast.makeText(this, "Download failed: ${e.message}", Toast.LENGTH_LONG).show()
            }
        }
    }

    inner class AndroidBridge {
        @JavascriptInterface
        fun isAndroidApp(): Boolean = true

        @JavascriptInterface
        fun printPage() {
            runOnUiThread {
                val printManager = getSystemService(Context.PRINT_SERVICE) as PrintManager
                val adapter = webView.createPrintDocumentAdapter("GN Admin")
                printManager.print("GN Admin", adapter, PrintAttributes.Builder().build())
            }
        }

        @JavascriptInterface
        fun saveFile(dataUrl: String, filename: String, mimeType: String) {
            saveDataUrlToDownloads(dataUrl, filename, mimeType)
        }
    }
}
