package com.example.myapplication

import android.os.Bundle
import android.webkit.WebView
import android.webkit.WebViewClient
import android.webkit.WebChromeClient
import android.webkit.WebResourceRequest
import android.webkit.WebResourceError
import android.webkit.WebResourceResponse
import android.webkit.ValueCallback
import android.webkit.WebChromeClient.FileChooserParams
import android.util.Log
import androidx.appcompat.app.AppCompatActivity
import android.content.Intent
import android.provider.MediaStore
import android.net.Uri
import java.io.File
import android.os.Environment
import android.content.pm.PackageManager
import androidx.core.content.FileProvider
import java.text.SimpleDateFormat
import java.util.Date
import java.util.Locale
import androidx.activity.result.contract.ActivityResultContracts
import androidx.activity.result.ActivityResultLauncher
import androidx.activity.OnBackPressedCallback

class MainActivity : AppCompatActivity() {
    private lateinit var webView: WebView
    private val TAG = "MainActivity"
    private var fileUploadCallback: ValueCallback<Array<android.net.Uri>>? = null
    private var cameraImageUri: Uri? = null
    
    // Activity Result Launchers for camera and file chooser
    private lateinit var cameraLauncher: ActivityResultLauncher<Intent>
    private lateinit var fileChooserLauncher: ActivityResultLauncher<Intent>

    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        
        // Hide the action bar
        supportActionBar?.hide()
        
        // Initialize Activity Result Launchers
        cameraLauncher = registerForActivityResult(ActivityResultContracts.StartActivityForResult()) { result ->
            handleCameraResult(result.resultCode, result.data)
        }
        
        fileChooserLauncher = registerForActivityResult(ActivityResultContracts.StartActivityForResult()) { result ->
            handleFileChooserResult(result.resultCode, result.data)
        }
        
        // Handle back button press
        onBackPressedDispatcher.addCallback(this, object : OnBackPressedCallback(true) {
            override fun handleOnBackPressed() {
                if (webView.canGoBack()) {
                    webView.goBack()
                } else {
                    finish()
                }
            }
        })
        
        webView = WebView(this)
        setContentView(webView)
        
        setupWebView()
        
        // Load the web app from local assets (no server needed!)
        webView.loadUrl("file:///android_asset/index.html")
    }

    private fun setupWebView() {
        val settings = webView.settings
        
        // Enable JavaScript
        settings.javaScriptEnabled = true
        settings.domStorageEnabled = true
        settings.allowFileAccess = true
        settings.allowContentAccess = true
        
        // Enable additional settings for better compatibility
        settings.setSupportZoom(true)
        settings.builtInZoomControls = false
        settings.displayZoomControls = false
        
        // Enable media playback and camera
        settings.mediaPlaybackRequiresUserGesture = false
        
        // Enable debugging (remove in production)
        WebView.setWebContentsDebuggingEnabled(true)
        
        // Set WebViewClient to handle page navigation
        webView.webViewClient = object : WebViewClient() {
            override fun shouldOverrideUrlLoading(
                view: WebView?,
                request: WebResourceRequest?
            ): Boolean {
                return false
            }

            override fun onReceivedError(
                view: WebView?,
                request: WebResourceRequest?,
                error: WebResourceError?
            ) {
                super.onReceivedError(view, request, error)
                Log.e(TAG, "WebView error: ${error?.description}")
            }
        }
        
        // Set WebChromeClient for better JavaScript support and file uploads
        webView.webChromeClient = object : WebChromeClient() {
            override fun onShowFileChooser(
                webView: WebView?,
                filePathCallback: ValueCallback<Array<android.net.Uri>>?,
                fileChooserParams: FileChooserParams?
            ): Boolean {
                fileUploadCallback = filePathCallback
                
                // Always try to open camera first (since our app only uses file chooser for images)
                // This ensures camera opens directly instead of file chooser
                try {
                    val cameraIntent = Intent(MediaStore.ACTION_IMAGE_CAPTURE)
                    if (cameraIntent.resolveActivity(packageManager) != null) {
                        Log.d(TAG, "Opening camera directly...")
                        // Create a file to save the image
                        val photoFile = createImageFile()
                        if (photoFile != null) {
                            val photoURI = FileProvider.getUriForFile(
                                this@MainActivity,
                                "${packageName}.fileprovider",
                                photoFile
                            )
                            cameraImageUri = photoURI
                            cameraIntent.putExtra(MediaStore.EXTRA_OUTPUT, photoURI)
                            cameraIntent.addFlags(Intent.FLAG_GRANT_WRITE_URI_PERMISSION)
                            cameraIntent.addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION)
                            cameraLauncher.launch(cameraIntent)
                            return true
                        } else {
                            Log.e(TAG, "Failed to create image file")
                        }
                    } else {
                        Log.e(TAG, "No camera app found")
                    }
                } catch (e: Exception) {
                    Log.e(TAG, "Error opening camera: ${e.message}")
                    e.printStackTrace()
                }
                
                // Last resort: use default file chooser
                try {
                    val intent = fileChooserParams?.createIntent()
                    if (intent != null) {
                        fileChooserLauncher.launch(intent)
                        return true
                    }
                } catch (e: Exception) {
                    Log.e(TAG, "Error with file chooser: ${e.message}")
                    e.printStackTrace()
                }
                
                fileUploadCallback = null
                return false
            }
        }
    }


    private fun createImageFile(): File? {
        try {
            val timeStamp = SimpleDateFormat("yyyyMMdd_HHmmss", Locale.getDefault()).format(Date())
            val imageFileName = "JPEG_${timeStamp}_"
            val storageDir = getExternalFilesDir(Environment.DIRECTORY_PICTURES)
            val image = File.createTempFile(
                imageFileName,
                ".jpg",
                storageDir
            )
            return image
        } catch (e: Exception) {
            Log.e(TAG, "Error creating image file: ${e.message}")
            return null
        }
    }

    private fun handleCameraResult(resultCode: Int, data: Intent?) {
        if (fileUploadCallback != null) {
            if (resultCode == RESULT_OK && cameraImageUri != null) {
                // Grant URI permissions to WebView
                grantUriPermission(
                    webView.context.packageName,
                    cameraImageUri!!,
                    Intent.FLAG_GRANT_READ_URI_PERMISSION or Intent.FLAG_GRANT_WRITE_URI_PERMISSION
                )
                fileUploadCallback?.onReceiveValue(arrayOf(cameraImageUri!!))
            } else {
                fileUploadCallback?.onReceiveValue(null)
            }
            fileUploadCallback = null
            cameraImageUri = null
        }
    }
    
    private fun handleFileChooserResult(resultCode: Int, data: Intent?) {
        if (fileUploadCallback != null) {
            val results = if (resultCode == RESULT_OK && data != null) {
                arrayOf(data.data ?: android.net.Uri.EMPTY)
            } else {
                null
            }
            fileUploadCallback?.onReceiveValue(results)
            fileUploadCallback = null
        }
    }

    override fun onDestroy() {
        webView.destroy()
        super.onDestroy()
    }
}

