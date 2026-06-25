package com.happ.helloworld

import android.Manifest
import android.content.ContentUris
import android.content.ContentValues
import android.content.Context
import android.content.pm.PackageManager
import android.net.Uri
import android.os.Build
import android.os.Environment
import android.provider.MediaStore
import android.util.Log
import androidx.core.content.ContextCompat
import com.facebook.react.bridge.Arguments
import com.facebook.react.bridge.Promise
import com.facebook.react.bridge.ReactApplicationContext
import com.facebook.react.bridge.ReactContextBaseJavaModule
import com.facebook.react.bridge.ReactMethod
import java.io.File
import java.io.IOException
import java.util.concurrent.Executors

class DocumentStorageModule(private val context: ReactApplicationContext) :
    ReactContextBaseJavaModule(context) {

  private val ioExecutor = Executors.newSingleThreadExecutor()

  override fun getName(): String = "DocumentStorage"

  override fun invalidate() {
    ioExecutor.shutdown()
    super.invalidate()
  }

  @ReactMethod
  fun getAppInfo(promise: Promise) {
    ioExecutor.execute {
      try {
        val packageInfo = context.packageManager.getPackageInfo(context.packageName, 0)
        val info = Arguments.createMap()
        info.putString("version", packageInfo.versionName ?: "")
        info.putString("buildDate", BuildConfig.BUILD_DATE)
        promise.resolve(info)
      } catch (error: Exception) {
        Log.e(TAG, "getAppInfo failed", error)
        promise.reject("error.technical", "error.technical", error)
      }
    }
  }

  @ReactMethod
  fun exitApplication() {
    reactApplicationContext.runOnUiQueueThread {
      reactApplicationContext.currentActivity?.finishAffinity()
    }
  }

  @ReactMethod
  fun getStorageBasePath(promise: Promise) {
    ioExecutor.execute {
      try {
        promise.resolve(readStorageBasePath())
      } catch (error: Exception) {
        Log.e(TAG, "getStorageBasePath failed", error)
        promise.reject("error.technical", "error.technical", error)
      }
    }
  }

  @ReactMethod
  fun setStorageBasePath(basePath: String, promise: Promise) {
    ioExecutor.execute {
      try {
        val normalized = normalizeBasePath(basePath)
        val current = readStorageBasePath()
        if (normalized != current) {
          migrateStorage(current, normalized)
          writeStorageBasePath(normalized)
        }
        promise.resolve(displayPath(normalized))
      } catch (error: IOException) {
        Log.e(TAG, "setStorageBasePath failed", error)
        val labelKey = error.message ?: ERROR_STORAGE_MIGRATION_FAILED
        promise.reject(labelKey, labelKey, error)
      } catch (error: Exception) {
        Log.e(TAG, "setStorageBasePath failed", error)
        promise.reject("error.technical", "error.technical", error)
      }
    }
  }

  @ReactMethod
  fun listDocuments(promise: Promise) {
    ioExecutor.execute {
      try {
        val files =
            if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.Q) {
              listFromMediaStore(notesRelativePath())
            } else {
              listLegacy(notesRelativePath())
            }
        val array = Arguments.createArray()
        files.forEach { entry ->
          val map = Arguments.createMap()
          map.putString("fileName", entry.fileName)
          map.putDouble("modifiedAtMs", entry.modifiedAtMs.toDouble())
          array.pushMap(map)
        }
        promise.resolve(array)
      } catch (error: Exception) {
        Log.e(TAG, "listDocuments failed", error)
        val labelKey = error.message ?: ERROR_READ_FAILED
        promise.reject(labelKey, labelKey, error)
      }
    }
  }

  @ReactMethod
  fun loadDocument(fileName: String, promise: Promise) {
    ioExecutor.execute {
      try {
        val safeName = sanitizeFileName(fileName)
        val relativePath = notesRelativePath()
        val content =
            if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.Q) {
              loadFromMediaStore(relativePath, safeName)
            } else {
              loadLegacy(relativePath, safeName)
            }
        promise.resolve(content)
      } catch (error: Exception) {
        Log.e(TAG, "loadDocument failed", error)
        val labelKey = error.message ?: ERROR_READ_FAILED
        promise.reject(labelKey, labelKey, error)
      }
    }
  }

  @ReactMethod
  fun deleteDocument(fileName: String, promise: Promise) {
    ioExecutor.execute {
      try {
        val safeName = sanitizeFileName(fileName)
        val relativePath = notesRelativePath()
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.Q) {
          deleteFromMediaStore(relativePath, safeName)
        } else {
          deleteLegacy(relativePath, safeName)
        }
        promise.resolve(null)
      } catch (error: Exception) {
        Log.e(TAG, "deleteDocument failed", error)
        val labelKey = error.message ?: ERROR_WRITE_FAILED
        promise.reject(labelKey, labelKey, error)
      }
    }
  }

  @ReactMethod
  fun saveDocument(content: String, fileName: String, promise: Promise) {
    ioExecutor.execute {
      try {
        val safeName = sanitizeFileName(fileName)
        val relativePath = notesRelativePath()
        val savedPath =
            if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.Q) {
              saveWithMediaStore(content, safeName, relativePath)
            } else {
              saveLegacy(content, safeName, relativePath)
            }
        promise.resolve(savedPath)
      } catch (error: Exception) {
        Log.e(TAG, "saveDocument failed", error)
        val labelKey = error.message ?: ERROR_SAVE_FAILED
        promise.reject(labelKey, labelKey, error)
      }
    }
  }

  private fun readStorageBasePath(): String {
    val prefs = context.getSharedPreferences(PREFS_NAME, Context.MODE_PRIVATE)
    return prefs.getString(KEY_STORAGE_BASE, DEFAULT_STORAGE_BASE) ?: DEFAULT_STORAGE_BASE
  }

  private fun writeStorageBasePath(basePath: String) {
    context
        .getSharedPreferences(PREFS_NAME, Context.MODE_PRIVATE)
        .edit()
        .putString(KEY_STORAGE_BASE, basePath)
        .apply()
  }

  private fun notesRelativePath(): String = "${readStorageBasePath()}/$APP_FOLDER"

  private fun displayPath(basePath: String): String = "$basePath/$APP_FOLDER"

  private fun normalizeBasePath(basePath: String): String {
    val trimmed = basePath.trim().replace('\\', '/')
    val segments =
        trimmed.split('/').map { it.trim() }.filter { it.isNotEmpty() }

    if (segments.isEmpty()) {
      throw IOException(ERROR_INVALID_STORAGE_PATH)
    }

    segments.forEach { segment ->
      if (segment == ".." || segment == ".") {
        throw IOException(ERROR_INVALID_STORAGE_PATH)
      }
      if (INVALID_CHARS.containsMatchIn(segment)) {
        throw IOException(ERROR_INVALID_STORAGE_PATH)
      }
      if (segment.equals(APP_FOLDER, ignoreCase = true)) {
        throw IOException(ERROR_INVALID_STORAGE_PATH)
      }
    }

    return segments.joinToString("/")
  }

  private fun migrateStorage(oldBase: String, newBase: String) {
    val oldRelativePath = "$oldBase/$APP_FOLDER"
    val newRelativePath = "$newBase/$APP_FOLDER"
    if (oldRelativePath == newRelativePath) {
      return
    }

    val files =
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.Q) {
          listFromMediaStore(oldRelativePath)
        } else {
          listLegacy(oldRelativePath)
        }

    files.forEach { entry ->
      val content =
          if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.Q) {
            loadFromMediaStore(oldRelativePath, entry.fileName)
          } else {
            loadLegacy(oldRelativePath, entry.fileName)
          }

      if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.Q) {
        saveWithMediaStore(content, entry.fileName, newRelativePath)
        deleteFromMediaStore(oldRelativePath, entry.fileName)
      } else {
        saveLegacy(content, entry.fileName, newRelativePath)
        deleteLegacy(oldRelativePath, entry.fileName)
      }
    }

    removeLegacyNotesDirectory(oldRelativePath)
  }

  private fun removeLegacyNotesDirectory(relativePath: String) {
    val remaining =
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.Q) {
          listFromMediaStore(relativePath)
        } else {
          listLegacy(relativePath)
        }
    if (remaining.isNotEmpty()) {
      throw IOException(ERROR_STORAGE_MIGRATION_FAILED)
    }

    val directory = legacyDirectory(relativePath)
    if (!directory.exists()) {
      return
    }

    if (!directory.deleteRecursively()) {
      throw IOException(ERROR_STORAGE_MIGRATION_FAILED)
    }
  }

  private fun sanitizeFileName(fileName: String): String {
    val trimmed = fileName.trim()
    if (trimmed.isEmpty() || trimmed.contains("..")) {
      throw IOException(ERROR_INVALID_FILE_NAME)
    }
    if (INVALID_CHARS.containsMatchIn(trimmed)) {
      throw IOException(ERROR_INVALID_FILE_NAME)
    }
    return trimmed
  }

  private fun saveWithMediaStore(
      content: String,
      fileName: String,
      relativePath: String,
  ): String {
    val resolver = context.contentResolver
    val collection = MediaStore.Files.getContentUri(MediaStore.VOLUME_EXTERNAL_PRIMARY)
    val bytes = content.toByteArray(Charsets.UTF_8)

    val existingUri = findExistingFile(resolver, collection, relativePath, fileName)
    if (existingUri != null) {
      writeContent(resolver, existingUri, bytes)
      return displayPath(readStorageBasePath()) + "/$fileName"
    }

    val values =
        ContentValues().apply {
          put(MediaStore.MediaColumns.DISPLAY_NAME, fileName)
          put(MediaStore.MediaColumns.MIME_TYPE, MIME_TYPE)
          put(MediaStore.MediaColumns.RELATIVE_PATH, relativePath)
          put(MediaStore.MediaColumns.IS_PENDING, 1)
        }

    val uri =
        resolver.insert(collection, values)
            ?: throw IOException(ERROR_CREATE_FILE_FAILED)

    try {
      writeContent(resolver, uri, bytes)
    } catch (error: Exception) {
      resolver.delete(uri, null, null)
      throw error
    }

    val clearPending =
        ContentValues().apply { put(MediaStore.MediaColumns.IS_PENDING, 0) }
    resolver.update(uri, clearPending, null, null)

    return displayPath(readStorageBasePath()) + "/$fileName"
  }

  private fun writeContent(
      resolver: android.content.ContentResolver,
      uri: Uri,
      bytes: ByteArray,
  ) {
    val stream =
        resolver.openOutputStream(uri)
            ?: resolver.openOutputStream(uri, "w")
            ?: throw IOException(ERROR_WRITE_FAILED)

    stream.use { it.write(bytes) }
  }

  private data class DocumentEntry(val fileName: String, val modifiedAtMs: Long)

  private fun listFromMediaStore(relativePath: String): List<DocumentEntry> {
    val resolver = context.contentResolver
    val collection = MediaStore.Files.getContentUri(MediaStore.VOLUME_EXTERNAL_PRIMARY)
    val projection =
        arrayOf(
            MediaStore.MediaColumns.DISPLAY_NAME,
            MediaStore.MediaColumns.DATE_MODIFIED,
        )
    val selection =
        "(${MediaStore.MediaColumns.RELATIVE_PATH} = ? OR " +
            "${MediaStore.MediaColumns.RELATIVE_PATH} = ?)"
    val selectionArgs = arrayOf(relativePath, "$relativePath/")
    val entries = linkedMapOf<String, DocumentEntry>()

    resolver
        .query(
            collection,
            projection,
            selection,
            selectionArgs,
            "${MediaStore.MediaColumns.DISPLAY_NAME} ASC",
        )
        ?.use { cursor ->
          val nameIndex = cursor.getColumnIndexOrThrow(MediaStore.MediaColumns.DISPLAY_NAME)
          val modifiedIndex = cursor.getColumnIndexOrThrow(MediaStore.MediaColumns.DATE_MODIFIED)
          while (cursor.moveToNext()) {
            val fileName = cursor.getString(nameIndex)
            val modifiedAtMs = cursor.getLong(modifiedIndex) * 1000L
            entries[fileName] = DocumentEntry(fileName, modifiedAtMs)
          }
        }

    return entries.values.toList()
  }

  private fun listLegacy(relativePath: String): List<DocumentEntry> {
    if (
        ContextCompat.checkSelfPermission(
            context,
            Manifest.permission.READ_EXTERNAL_STORAGE,
        ) != PackageManager.PERMISSION_GRANTED
    ) {
      throw IOException(ERROR_STORAGE_PERMISSION_REQUIRED)
    }

    val directory = legacyDirectory(relativePath)
    if (!directory.exists()) {
      return emptyList()
    }

    return directory
        .listFiles()
        ?.filter { it.isFile }
        ?.map { DocumentEntry(it.name, it.lastModified()) }
        ?.sortedBy { it.fileName }
        ?: emptyList()
  }

  private fun deleteFromMediaStore(relativePath: String, fileName: String) {
    val resolver = context.contentResolver
    val collection = MediaStore.Files.getContentUri(MediaStore.VOLUME_EXTERNAL_PRIMARY)
    val uri = findExistingFile(resolver, collection, relativePath, fileName) ?: return

    if (resolver.delete(uri, null, null) == 0) {
      throw IOException(ERROR_WRITE_FAILED)
    }
  }

  private fun deleteLegacy(relativePath: String, fileName: String) {
    if (
        ContextCompat.checkSelfPermission(
            context,
            Manifest.permission.WRITE_EXTERNAL_STORAGE,
        ) != PackageManager.PERMISSION_GRANTED
    ) {
      throw IOException(ERROR_STORAGE_PERMISSION_REQUIRED)
    }

    val file = File(legacyDirectory(relativePath), fileName)
    if (file.exists() && !file.delete()) {
      throw IOException(ERROR_WRITE_FAILED)
    }
  }

  private fun loadFromMediaStore(relativePath: String, fileName: String): String {
    val resolver = context.contentResolver
    val collection = MediaStore.Files.getContentUri(MediaStore.VOLUME_EXTERNAL_PRIMARY)
    val uri = findExistingFile(resolver, collection, relativePath, fileName) ?: return ""

    resolver.openInputStream(uri)?.use { stream ->
      return stream.readBytes().toString(Charsets.UTF_8)
    }
    throw IOException(ERROR_READ_FAILED)
  }

  private fun loadLegacy(relativePath: String, fileName: String): String {
    if (
        ContextCompat.checkSelfPermission(
            context,
            Manifest.permission.READ_EXTERNAL_STORAGE,
        ) != PackageManager.PERMISSION_GRANTED
    ) {
      throw IOException(ERROR_STORAGE_PERMISSION_REQUIRED)
    }

    val file = File(legacyDirectory(relativePath), fileName)
    if (!file.exists()) {
      return ""
    }
    return file.readText(Charsets.UTF_8)
  }

  private fun findExistingFile(
      resolver: android.content.ContentResolver,
      collection: Uri,
      relativePath: String,
      fileName: String,
  ): Uri? {
    val projection = arrayOf(MediaStore.MediaColumns._ID)
    val selection =
        "${MediaStore.MediaColumns.DISPLAY_NAME} = ? AND " +
            "(${MediaStore.MediaColumns.RELATIVE_PATH} = ? OR " +
            "${MediaStore.MediaColumns.RELATIVE_PATH} = ?)"
    val selectionArgs =
        arrayOf(fileName, relativePath, "$relativePath/")

    resolver.query(collection, projection, selection, selectionArgs, null)?.use { cursor ->
      if (cursor.moveToFirst()) {
        val id = cursor.getLong(cursor.getColumnIndexOrThrow(MediaStore.MediaColumns._ID))
        return ContentUris.withAppendedId(collection, id)
      }
    }

    return null
  }

  private fun saveLegacy(
      content: String,
      fileName: String,
      relativePath: String,
  ): String {
    if (
        ContextCompat.checkSelfPermission(
            context,
            Manifest.permission.WRITE_EXTERNAL_STORAGE,
        ) != PackageManager.PERMISSION_GRANTED
    ) {
      throw IOException(ERROR_STORAGE_PERMISSION_REQUIRED)
    }

    val directory = legacyDirectory(relativePath)

    if (!directory.exists() && !directory.mkdirs()) {
      throw IOException(ERROR_CREATE_DIR_FAILED)
    }

    File(directory, fileName).writeText(content, Charsets.UTF_8)
    return displayPath(readStorageBasePath()) + "/$fileName"
  }

  private fun legacyDirectory(relativePath: String): File {
    val segments = relativePath.split('/').filter { it.isNotEmpty() }
    var directory = Environment.getExternalStorageDirectory()
    segments.forEach { segment ->
      directory = File(directory, segment)
    }
    return directory
  }

  companion object {
    private const val TAG = "DocumentStorage"
    private const val PREFS_NAME = "happnotes_document_storage"
    private const val KEY_STORAGE_BASE = "storage_base_path"
    private const val DEFAULT_STORAGE_BASE = "Documents"
    private const val APP_FOLDER = "HAppNotes"
    private const val MIME_TYPE = "text/plain"
    private const val ERROR_SAVE_FAILED = "error.saveFailed"
    private const val ERROR_CREATE_FILE_FAILED = "error.createFileFailed"
    private const val ERROR_WRITE_FAILED = "error.writeFailed"
    private const val ERROR_CREATE_DIR_FAILED = "error.createDirFailed"
    private const val ERROR_STORAGE_PERMISSION_REQUIRED = "error.storagePermissionRequired"
    private const val ERROR_INVALID_FILE_NAME = "error.invalidFileName"
    private const val ERROR_READ_FAILED = "error.readFailed"
    private const val ERROR_INVALID_STORAGE_PATH = "error.invalidStoragePath"
    private const val ERROR_STORAGE_MIGRATION_FAILED = "error.storageMigrationFailed"
    private val INVALID_CHARS = Regex("[\\\\/:*?\"<>|]")
  }
}
