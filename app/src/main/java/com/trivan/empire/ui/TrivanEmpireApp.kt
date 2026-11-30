package com.trivan.empire.ui

import androidx.activity.compose.rememberLauncherForActivityResult
import androidx.activity.result.contract.ActivityResultContracts
import androidx.compose.runtime.Composable
import androidx.compose.runtime.collectAsState
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.ui.platform.LocalContext
import androidx.lifecycle.viewmodel.compose.viewModel
import androidx.navigation.NavType
import androidx.navigation.compose.NavHost
import androidx.navigation.compose.composable
import androidx.navigation.compose.rememberNavController
import androidx.navigation.navArgument
import com.trivan.empire.data.model.Subject
import com.trivan.empire.ui.components.DeleteConfirmDialog
import com.trivan.empire.ui.components.UploadPdfDialog
import com.trivan.empire.ui.screens.HomeScreen
import com.trivan.empire.ui.screens.PdfReaderScreen
import com.trivan.empire.ui.screens.SubjectDetailScreen
import com.trivan.empire.ui.viewmodel.LibraryViewModel

@Composable
fun TrivanEmpireApp() {
    val context = LocalContext.current
    val viewModel: LibraryViewModel = viewModel(
        factory = LibraryViewModel.factory(context.applicationContext)
    )
    val state by viewModel.uiState.collectAsState()
    val navController = rememberNavController()

    var uploadTargetSubject by remember { mutableStateOf(Subject.ACCOUNTING) }

    val pdfPickerLauncher = rememberLauncherForActivityResult(
        contract = ActivityResultContracts.OpenDocument()
    ) { uri ->
        if (uri != null) {
            viewModel.prepareImport(uri = uri, defaultSubject = uploadTargetSubject)
        }
    }

    NavHost(
        navController = navController,
        startDestination = "home"
    ) {
        composable("home") {
            HomeScreen(
                state = state,
                onSearchQueryChange = viewModel::updateSearchQuery,
                onSelectSubjectFilter = viewModel::selectSubjectFilter,
                onCycleSort = viewModel::cycleSortOrder,
                onOpenSubject = { subject ->
                    viewModel.updateSearchQuery("")
                    navController.navigate("subject/${subject.id}")
                },
                onOpenPdf = { doc ->
                    navController.navigate("reader/${doc.id}")
                },
                onDeletePdf = viewModel::requestDelete,
                onRequestUpload = {
                    uploadTargetSubject = state.selectedSubjectFilter ?: Subject.ACCOUNTING
                    pdfPickerLauncher.launch(arrayOf("application/pdf"))
                },
                onClearStatusMessage = viewModel::clearStatusMessage
            )
        }

        composable(
            route = "subject/{subjectId}",
            arguments = listOf(navArgument("subjectId") { type = NavType.StringType })
        ) { backStackEntry ->
            val subjectId = backStackEntry.arguments?.getString("subjectId") ?: Subject.ACCOUNTING.id
            val subject = Subject.fromId(subjectId)

            SubjectDetailScreen(
                subject = subject,
                state = state,
                onSearchQueryChange = viewModel::updateSearchQuery,
                onCycleSort = viewModel::cycleSortOrder,
                onBack = {
                    viewModel.updateSearchQuery("")
                    navController.popBackStack()
                },
                onOpenPdf = { doc ->
                    navController.navigate("reader/${doc.id}")
                },
                onDeletePdf = viewModel::requestDelete,
                onRequestUpload = {
                    uploadTargetSubject = subject
                    pdfPickerLauncher.launch(arrayOf("application/pdf"))
                },
                onClearStatusMessage = viewModel::clearStatusMessage
            )
        }

        composable(
            route = "reader/{docId}",
            arguments = listOf(navArgument("docId") { type = NavType.StringType })
        ) { backStackEntry ->
            val docId = backStackEntry.arguments?.getString("docId").orEmpty()
            val document = viewModel.getDocumentById(docId)

            if (document != null) {
                PdfReaderScreen(
                    document = document,
                    onBack = { navController.popBackStack() },
                    onRequestDelete = { viewModel.requestDelete(document) }
                )
            }
        }
    }

    state.pendingImport?.let { pending ->
        UploadPdfDialog(
            pendingImport = pending,
            onDismiss = viewModel::dismissImportDialog,
            onConfirm = { subject, title ->
                viewModel.confirmImport(pending.uri, subject, title)
            }
        )
    }

    state.pendingDeleteDoc?.let { targetDoc ->
        DeleteConfirmDialog(
            document = targetDoc,
            onDismiss = viewModel::dismissDeleteDialog,
            onConfirm = {
                val isCurrentlyReading = navController.currentDestination?.route?.startsWith("reader/") == true
                viewModel.confirmDelete(
                    onDeleted = {
                        if (isCurrentlyReading) {
                            navController.popBackStack()
                        }
                    }
                )
            }
        )
    }
}
