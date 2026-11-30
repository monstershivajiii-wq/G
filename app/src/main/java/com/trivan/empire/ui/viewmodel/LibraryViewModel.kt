package com.trivan.empire.ui.viewmodel

import android.content.Context
import android.net.Uri
import androidx.lifecycle.ViewModel
import androidx.lifecycle.ViewModelProvider
import androidx.lifecycle.viewModelScope
import com.trivan.empire.data.model.PdfDocument
import com.trivan.empire.data.model.Subject
import com.trivan.empire.data.repository.PdfLibraryRepository
import kotlinx.coroutines.flow.MutableStateFlow
import kotlinx.coroutines.flow.StateFlow
import kotlinx.coroutines.flow.asStateFlow
import kotlinx.coroutines.flow.update
import kotlinx.coroutines.launch

enum class SortOrder(val label: String) {
    NEWEST("Newest"),
    TITLE_AZ("Name A–Z"),
    SIZE_DESC("Largest")
}

data class PendingImport(
    val uri: Uri,
    val suggestedTitle: String,
    val defaultSubject: Subject
)

data class LibraryUiState(
    val documents: List<PdfDocument> = emptyList(),
    val searchQuery: String = "",
    val selectedSubjectFilter: Subject? = null,
    val sortOrder: SortOrder = SortOrder.NEWEST,
    val isLoading: Boolean = true,
    val isImporting: Boolean = false,
    val pendingImport: PendingImport? = null,
    val pendingDeleteDoc: PdfDocument? = null,
    val statusMessage: String? = null
) {
    fun filteredDocuments(subjectOverride: Subject? = null): List<PdfDocument> {
        val activeSubject = subjectOverride ?: selectedSubjectFilter
        val query = searchQuery.trim().lowercase()

        val filtered = documents.filter { doc ->
            val matchesSubject = activeSubject == null || doc.subjectId == activeSubject.id
            val matchesQuery = query.isEmpty() ||
                doc.title.lowercase().contains(query) ||
                doc.fileName.lowercase().contains(query) ||
                doc.subject.title.lowercase().contains(query) ||
                doc.subject.code.lowercase().contains(query)
            matchesSubject && matchesQuery
        }

        return when (sortOrder) {
            SortOrder.NEWEST -> filtered.sortedByDescending { it.addedAtMillis }
            SortOrder.TITLE_AZ -> filtered.sortedBy { it.title.lowercase() }
            SortOrder.SIZE_DESC -> filtered.sortedByDescending { it.sizeBytes }
        }
    }

    fun countForSubject(subject: Subject): Int {
        return documents.count { it.subjectId == subject.id }
    }

    fun totalStorageBytes(): Long {
        return documents.sumOf { it.sizeBytes }
    }
}

class LibraryViewModel(
    private val repository: PdfLibraryRepository
) : ViewModel() {

    private val _uiState = MutableStateFlow(LibraryUiState())
    val uiState: StateFlow<LibraryUiState> = _uiState.asStateFlow()

    init {
        refreshLibrary()
    }

    fun refreshLibrary() {
        viewModelScope.launch {
            _uiState.update { it.copy(isLoading = true) }
            val docs = repository.loadDocuments()
            _uiState.update { it.copy(documents = docs, isLoading = false) }
        }
    }

    fun updateSearchQuery(query: String) {
        _uiState.update { it.copy(searchQuery = query) }
    }

    fun selectSubjectFilter(subject: Subject?) {
        _uiState.update { it.copy(selectedSubjectFilter = subject) }
    }

    fun cycleSortOrder() {
        val entries = SortOrder.entries
        _uiState.update { state ->
            val nextIdx = (entries.indexOf(state.sortOrder) + 1) % entries.size
            state.copy(sortOrder = entries[nextIdx])
        }
    }

    fun prepareImport(uri: Uri, defaultSubject: Subject = Subject.ACCOUNTING) {
        val displayName = repository.resolveDisplayName(uri)
        val cleanTitle = displayName
            .removeSuffix(".pdf")
            .removeSuffix(".PDF")
            .replace('_', ' ')
            .trim()
            .ifEmpty { "Study Document" }

        _uiState.update {
            it.copy(
                pendingImport = PendingImport(
                    uri = uri,
                    suggestedTitle = cleanTitle,
                    defaultSubject = defaultSubject
                )
            )
        }
    }

    fun dismissImportDialog() {
        _uiState.update { it.copy(pendingImport = null) }
    }

    fun confirmImport(uri: Uri, subject: Subject, title: String) {
        viewModelScope.launch {
            _uiState.update { it.copy(isImporting = true, pendingImport = null) }
            val result = repository.importPdfFromUri(uri, subject, title)
            result.fold(
                onSuccess = { newDoc ->
                    val updated = repository.loadDocuments()
                    _uiState.update {
                        it.copy(
                            documents = updated,
                            isImporting = false,
                            statusMessage = "Saved \"${newDoc.title}\" to ${subject.title}"
                        )
                    }
                },
                onFailure = { error ->
                    _uiState.update {
                        it.copy(
                            isImporting = false,
                            statusMessage = error.message ?: "Could not save PDF"
                        )
                    }
                }
            )
        }
    }

    fun requestDelete(doc: PdfDocument) {
        _uiState.update { it.copy(pendingDeleteDoc = doc) }
    }

    fun dismissDeleteDialog() {
        _uiState.update { it.copy(pendingDeleteDoc = null) }
    }

    fun confirmDelete(onDeleted: (() -> Unit)? = null) {
        val target = _uiState.value.pendingDeleteDoc ?: return
        viewModelScope.launch {
            _uiState.update { it.copy(pendingDeleteDoc = null) }
            repository.deletePdf(target).fold(
                onSuccess = {
                    val updated = repository.loadDocuments()
                    _uiState.update {
                        it.copy(
                            documents = updated,
                            statusMessage = "Deleted \"${target.title}\""
                        )
                    }
                    onDeleted?.invoke()
                },
                onFailure = { error ->
                    _uiState.update {
                        it.copy(statusMessage = error.message ?: "Failed to delete PDF")
                    }
                }
            )
        }
    }

    fun clearStatusMessage() {
        _uiState.update { it.copy(statusMessage = null) }
    }

    fun getDocumentById(id: String): PdfDocument? {
        return _uiState.value.documents.firstOrNull { it.id == id }
    }

    companion object {
        fun factory(appContext: Context): ViewModelProvider.Factory {
            return object : ViewModelProvider.Factory {
                @Suppress("UNCHECKED_CAST")
                override fun <T : ViewModel> create(modelClass: Class<T>): T {
                    return LibraryViewModel(PdfLibraryRepository(appContext)) as T
                }
            }
        }
    }
}
