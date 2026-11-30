package com.trivan.empire.ui.screens

import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.PaddingValues
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.foundation.lazy.LazyRow
import androidx.compose.foundation.lazy.items
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.rounded.Add
import androidx.compose.material.icons.rounded.MenuBook
import androidx.compose.material.icons.rounded.Sort
import androidx.compose.material.icons.rounded.UploadFile
import androidx.compose.material3.Button
import androidx.compose.material3.CircularProgressIndicator
import androidx.compose.material3.ExperimentalMaterial3Api
import androidx.compose.material3.ExtendedFloatingActionButton
import androidx.compose.material3.FilterChip
import androidx.compose.material3.Icon
import androidx.compose.material3.IconButton
import androidx.compose.material3.LinearProgressIndicator
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Scaffold
import androidx.compose.material3.SnackbarHost
import androidx.compose.material3.SnackbarHostState
import androidx.compose.material3.Surface
import androidx.compose.material3.Text
import androidx.compose.material3.TopAppBar
import androidx.compose.material3.TopAppBarDefaults
import androidx.compose.runtime.Composable
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.remember
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.dp
import com.trivan.empire.data.model.PdfDocument
import com.trivan.empire.data.model.Subject
import com.trivan.empire.data.model.formatFileSize
import com.trivan.empire.ui.components.PdfListItem
import com.trivan.empire.ui.components.SearchInputBar
import com.trivan.empire.ui.components.SubjectCard
import com.trivan.empire.ui.viewmodel.LibraryUiState

@OptIn(ExperimentalMaterial3Api::class)
@Composable
fun HomeScreen(
    state: LibraryUiState,
    onSearchQueryChange: (String) -> Unit,
    onSelectSubjectFilter: (Subject?) -> Unit,
    onCycleSort: () -> Unit,
    onOpenSubject: (Subject) -> Unit,
    onOpenPdf: (PdfDocument) -> Unit,
    onDeletePdf: (PdfDocument) -> Unit,
    onRequestUpload: () -> Unit,
    onClearStatusMessage: () -> Unit
) {
    val snackbarHostState = remember { SnackbarHostState() }

    LaunchedEffect(state.statusMessage) {
        val msg = state.statusMessage
        if (!msg.isNullOrBlank()) {
            snackbarHostState.showSnackbar(msg)
            onClearStatusMessage()
        }
    }

    val filteredDocs = remember(
        state.documents,
        state.searchQuery,
        state.selectedSubjectFilter,
        state.sortOrder
    ) {
        state.filteredDocuments()
    }

    Scaffold(
        topBar = {
            TopAppBar(
                title = {
                    Column {
                        Text(
                            text = "Trivan Empire",
                            style = MaterialTheme.typography.headlineSmall,
                            fontWeight = FontWeight.Bold
                        )
                        Text(
                            text = "${state.documents.size} PDFs · ${formatFileSize(state.totalStorageBytes())} offline",
                            style = MaterialTheme.typography.labelMedium,
                            color = MaterialTheme.colorScheme.onSurfaceVariant
                        )
                    }
                },
                actions = {
                    IconButton(onClick = onCycleSort) {
                        Icon(
                            imageVector = Icons.Rounded.Sort,
                            contentDescription = "Sort: ${state.sortOrder.label}"
                        )
                    }
                },
                colors = TopAppBarDefaults.topAppBarColors(
                    containerColor = MaterialTheme.colorScheme.background
                )
            )
        },
        floatingActionButton = {
            ExtendedFloatingActionButton(
                onClick = onRequestUpload,
                icon = {
                    Icon(
                        imageVector = Icons.Rounded.Add,
                        contentDescription = null
                    )
                },
                text = { Text("Upload PDF") },
                containerColor = MaterialTheme.colorScheme.primary,
                contentColor = MaterialTheme.colorScheme.onPrimary
            )
        },
        snackbarHost = { SnackbarHost(hostState = snackbarHostState) },
        containerColor = MaterialTheme.colorScheme.background
    ) { innerPadding ->
        if (state.isLoading) {
            Box(
                modifier = Modifier
                    .fillMaxSize()
                    .padding(innerPadding),
                contentAlignment = Alignment.Center
            ) {
                CircularProgressIndicator()
            }
            return@Scaffold
        }

        LazyColumn(
            modifier = Modifier
                .fillMaxSize()
                .padding(innerPadding),
            contentPadding = PaddingValues(start = 16.dp, end = 16.dp, top = 8.dp, bottom = 96.dp),
            verticalArrangement = Arrangement.spacedBy(16.dp)
        ) {
            if (state.isImporting) {
                item {
                    LinearProgressIndicator(modifier = Modifier.fillMaxWidth())
                }
            }

            item {
                SearchInputBar(
                    query = state.searchQuery,
                    onQueryChange = onSearchQueryChange,
                    placeholder = "Search PDFs across all subjects..."
                )
            }

            if (state.searchQuery.isBlank() && state.selectedSubjectFilter == null) {
                item {
                    Column(verticalArrangement = Arrangement.spacedBy(12.dp)) {
                        Text(
                            text = "Subjects",
                            style = MaterialTheme.typography.titleMedium,
                            color = MaterialTheme.colorScheme.onBackground
                        )
                        val subjects = Subject.entries
                        Column(verticalArrangement = Arrangement.spacedBy(12.dp)) {
                            Row(
                                modifier = Modifier.fillMaxWidth(),
                                horizontalArrangement = Arrangement.spacedBy(12.dp)
                            ) {
                                SubjectCard(
                                    subject = subjects[0],
                                    documentCount = state.countForSubject(subjects[0]),
                                    onClick = { onOpenSubject(subjects[0]) },
                                    modifier = Modifier.weight(1f)
                                )
                                SubjectCard(
                                    subject = subjects[1],
                                    documentCount = state.countForSubject(subjects[1]),
                                    onClick = { onOpenSubject(subjects[1]) },
                                    modifier = Modifier.weight(1f)
                                )
                            }
                            Row(
                                modifier = Modifier.fillMaxWidth(),
                                horizontalArrangement = Arrangement.spacedBy(12.dp)
                            ) {
                                SubjectCard(
                                    subject = subjects[2],
                                    documentCount = state.countForSubject(subjects[2]),
                                    onClick = { onOpenSubject(subjects[2]) },
                                    modifier = Modifier.weight(1f)
                                )
                                SubjectCard(
                                    subject = subjects[3],
                                    documentCount = state.countForSubject(subjects[3]),
                                    onClick = { onOpenSubject(subjects[3]) },
                                    modifier = Modifier.weight(1f)
                                )
                            }
                        }
                    }
                }
            }

            item {
                Column(verticalArrangement = Arrangement.spacedBy(10.dp)) {
                    Row(
                        modifier = Modifier.fillMaxWidth(),
                        horizontalArrangement = Arrangement.SpaceBetween,
                        verticalAlignment = Alignment.CenterVertically
                    ) {
                        Text(
                            text = if (state.searchQuery.isNotBlank()) {
                                "Search Results (${filteredDocs.size})"
                            } else {
                                "Library (${filteredDocs.size})"
                            },
                            style = MaterialTheme.typography.titleMedium,
                            color = MaterialTheme.colorScheme.onBackground
                        )
                        Text(
                            text = "Sorted: ${state.sortOrder.label}",
                            style = MaterialTheme.typography.labelMedium,
                            color = MaterialTheme.colorScheme.onSurfaceVariant
                        )
                    }

                    LazyRow(
                        horizontalArrangement = Arrangement.spacedBy(8.dp)
                    ) {
                        item {
                            FilterChip(
                                selected = state.selectedSubjectFilter == null,
                                onClick = { onSelectSubjectFilter(null) },
                                label = { Text("All") }
                            )
                        }
                        items(Subject.entries) { subject ->
                            FilterChip(
                                selected = state.selectedSubjectFilter == subject,
                                onClick = {
                                    onSelectSubjectFilter(
                                        if (state.selectedSubjectFilter == subject) null else subject
                                    )
                                },
                                label = { Text(subject.title) }
                            )
                        }
                    }
                }
            }

            if (filteredDocs.isEmpty()) {
                item {
                    Surface(
                        modifier = Modifier.fillMaxWidth(),
                        shape = RoundedCornerShape(18.dp),
                        color = MaterialTheme.colorScheme.surface
                    ) {
                        Column(
                            modifier = Modifier
                                .fillMaxWidth()
                                .padding(28.dp),
                            horizontalAlignment = Alignment.CenterHorizontally,
                            verticalArrangement = Arrangement.spacedBy(10.dp)
                        ) {
                            Icon(
                                imageVector = Icons.Rounded.MenuBook,
                                contentDescription = null,
                                tint = MaterialTheme.colorScheme.onSurfaceVariant,
                                modifier = Modifier.size(36.dp)
                            )
                            Text(
                                text = if (state.searchQuery.isNotBlank()) {
                                    "No matching PDFs found"
                                } else {
                                    "No PDFs saved yet"
                                },
                                style = MaterialTheme.typography.titleMedium
                            )
                            Text(
                                text = if (state.searchQuery.isNotBlank()) {
                                    "Try another keyword or clear the subject filter."
                                } else {
                                    "Upload study PDFs from your phone storage to keep them offline."
                                },
                                style = MaterialTheme.typography.bodyMedium,
                                color = MaterialTheme.colorScheme.onSurfaceVariant
                            )
                            if (state.searchQuery.isBlank()) {
                                Spacer(modifier = Modifier.height(4.dp))
                                Button(onClick = onRequestUpload) {
                                    Icon(
                                        imageVector = Icons.Rounded.UploadFile,
                                        contentDescription = null,
                                        modifier = Modifier.size(18.dp)
                                    )
                                    Text("  Upload from Storage")
                                }
                            }
                        }
                    }
                }
            } else {
                items(
                    items = filteredDocs,
                    key = { it.id }
                ) { doc ->
                    PdfListItem(
                        document = doc,
                        showSubjectLabel = true,
                        onOpen = { onOpenPdf(doc) },
                        onDelete = { onDeletePdf(doc) }
                    )
                }
            }
        }
    }
}
