package com.trivan.empire.data.model

import java.text.SimpleDateFormat
import java.util.Date
import java.util.Locale

data class PdfDocument(
    val id: String,
    val title: String,
    val fileName: String,
    val subjectId: String,
    val localPath: String,
    val sizeBytes: Long,
    val pageCount: Int,
    val addedAtMillis: Long
) {
    val subject: Subject
        get() = Subject.fromId(subjectId)
}

fun formatFileSize(bytes: Long): String {
    if (bytes < 1024L) return "$bytes B"
    val kb = bytes / 1024.0
    if (kb < 1024.0) return String.format(Locale.US, "%.1f KB", kb)
    val mb = kb / 1024.0
    return String.format(Locale.US, "%.2f MB", mb)
}

fun formatDate(millis: Long): String {
    val formatter = SimpleDateFormat("dd MMM yyyy", Locale.getDefault())
    return formatter.format(Date(millis))
}
