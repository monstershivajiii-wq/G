package com.trivan.empire.data.repository

import android.content.Context
import android.graphics.Color
import android.graphics.Paint
import android.graphics.Typeface
import android.graphics.pdf.PdfDocument as AndroidPdfDocument
import android.graphics.pdf.PdfRenderer
import android.net.Uri
import android.os.ParcelFileDescriptor
import android.provider.OpenableColumns
import com.trivan.empire.data.model.PdfDocument
import com.trivan.empire.data.model.Subject
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.sync.Mutex
import kotlinx.coroutines.sync.withLock
import kotlinx.coroutines.withContext
import org.json.JSONArray
import org.json.JSONObject
import java.io.File
import java.io.FileOutputStream
import java.util.UUID

class PdfLibraryRepository(private val context: Context) {

    private val mutex = Mutex()
    private val rootPdfDir: File = File(context.filesDir, "trivan_pdfs").apply { mkdirs() }
    private val metadataFile: File = File(context.filesDir, "trivan_library.json")
    private val prefs = context.getSharedPreferences("trivan_empire_prefs", Context.MODE_PRIVATE)

    suspend fun loadDocuments(): List<PdfDocument> = withContext(Dispatchers.IO) {
        mutex.withLock {
            seedStarterPdfsIfFirstRunLocked()
            readMetadataLocked().filter { File(it.localPath).exists() }
        }
    }

    fun resolveDisplayName(uri: Uri): String {
        var name = "Document.pdf"
        context.contentResolver.query(uri, arrayOf(OpenableColumns.DISPLAY_NAME), null, null, null)
            ?.use { cursor ->
                if (cursor.moveToFirst()) {
                    val idx = cursor.getColumnIndex(OpenableColumns.DISPLAY_NAME)
                    if (idx >= 0) {
                        val value = cursor.getString(idx)
                        if (!value.isNullOrBlank()) {
                            name = value
                        }
                    }
                }
            }
        return name
    }

    suspend fun importPdfFromUri(
        uri: Uri,
        subject: Subject,
        customTitle: String? = null
    ): Result<PdfDocument> = withContext(Dispatchers.IO) {
        runCatching {
            val originalName = resolveDisplayName(uri)
            val safeFileName = if (originalName.endsWith(".pdf", ignoreCase = true)) {
                originalName
            } else {
                "$originalName.pdf"
            }

            val id = UUID.randomUUID().toString()
            val subjectDir = File(rootPdfDir, subject.id).apply { mkdirs() }
            val destFile = File(subjectDir, "$id.pdf")

            val inputStream = context.contentResolver.openInputStream(uri)
                ?: throw IllegalStateException("Unable to read selected PDF from phone storage.")

            inputStream.use { input ->
                FileOutputStream(destFile).use { output ->
                    input.copyTo(output)
                }
            }

            val pageCount = try {
                ParcelFileDescriptor.open(destFile, ParcelFileDescriptor.MODE_READ_ONLY).use { pfd ->
                    PdfRenderer(pfd).use { renderer ->
                        renderer.pageCount
                    }
                }
            } catch (e: Exception) {
                destFile.delete()
                throw IllegalArgumentException("The selected file is not a valid PDF document.", e)
            }

            if (pageCount <= 0) {
                destFile.delete()
                throw IllegalArgumentException("The selected PDF has zero pages.")
            }

            val cleanTitle = customTitle?.trim().takeIf { !it.isNullOrEmpty() }
                ?: safeFileName.removeSuffix(".pdf").removeSuffix(".PDF")

            val doc = PdfDocument(
                id = id,
                title = cleanTitle,
                fileName = safeFileName,
                subjectId = subject.id,
                localPath = destFile.absolutePath,
                sizeBytes = destFile.length(),
                pageCount = pageCount,
                addedAtMillis = System.currentTimeMillis()
            )

            mutex.withLock {
                val current = readMetadataLocked().toMutableList()
                current.add(0, doc)
                writeMetadataLocked(current)
            }
            doc
        }
    }

    suspend fun deletePdf(document: PdfDocument): Result<Unit> = withContext(Dispatchers.IO) {
        runCatching {
            mutex.withLock {
                val file = File(document.localPath)
                if (file.exists()) {
                    file.delete()
                }
                val updated = readMetadataLocked().filterNot { it.id == document.id }
                writeMetadataLocked(updated)
            }
        }
    }

    private fun readMetadataLocked(): List<PdfDocument> {
        if (!metadataFile.exists()) return emptyList()
        return try {
            val raw = metadataFile.readText()
            if (raw.isBlank()) return emptyList()
            val array = JSONArray(raw)
            buildList {
                for (i in 0 until array.length()) {
                    val obj = array.getJSONObject(i)
                    add(
                        PdfDocument(
                            id = obj.getString("id"),
                            title = obj.getString("title"),
                            fileName = obj.getString("fileName"),
                            subjectId = obj.getString("subjectId"),
                            localPath = obj.getString("localPath"),
                            sizeBytes = obj.getLong("sizeBytes"),
                            pageCount = obj.getInt("pageCount"),
                            addedAtMillis = obj.getLong("addedAtMillis")
                        )
                    )
                }
            }
        } catch (_: Exception) {
            emptyList()
        }
    }

    private fun writeMetadataLocked(docs: List<PdfDocument>) {
        val array = JSONArray()
        docs.forEach { doc ->
            array.put(
                JSONObject().apply {
                    put("id", doc.id)
                    put("title", doc.title)
                    put("fileName", doc.fileName)
                    put("subjectId", doc.subjectId)
                    put("localPath", doc.localPath)
                    put("sizeBytes", doc.sizeBytes)
                    put("pageCount", doc.pageCount)
                    put("addedAtMillis", doc.addedAtMillis)
                }
            )
        }
        val tmpFile = File(context.filesDir, "trivan_library.json.tmp")
        tmpFile.writeText(array.toString(2))
        if (metadataFile.exists()) {
            metadataFile.delete()
        }
        tmpFile.renameTo(metadataFile)
    }

    private fun seedStarterPdfsIfFirstRunLocked() {
        if (prefs.getBoolean("starter_seeded_v1", false)) return

        val starterGuides = listOf(
            StarterGuide(
                subject = Subject.ACCOUNTING,
                title = "Accounting Fundamentals & Trial Balance",
                fileName = "Accounting_Fundamentals_Guide.pdf",
                sections = listOf(
                    "1. The Accounting Equation" to listOf(
                        "Assets = Liabilities + Owner's Equity.",
                        "Every financial transaction affects at least two accounts to preserve balance.",
                        "Debits increase Asset and Expense accounts; Credits increase Liability, Equity, and Revenue."
                    ),
                    "2. Financial Statements Overview" to listOf(
                        "Income Statement: Revenue minus Expenses equals Net Income over a period.",
                        "Balance Sheet: Snapshot of Assets, Liabilities, and Equity at a specific date.",
                        "Cash Flow Statement: Operating, Investing, and Financing cash movements."
                    ),
                    "3. Depreciation & Inventory" to listOf(
                        "Straight-Line Depreciation = (Cost - Salvage Value) / Useful Life.",
                        "FIFO matches older costs to Cost of Goods Sold; Weighted Average smooths unit cost."
                    )
                )
            ),
            StarterGuide(
                subject = Subject.BUSINESS_LAW,
                title = "Contract Act & Corporate Governance",
                fileName = "Business_Law_Essentials.pdf",
                sections = listOf(
                    "1. Essentials of a Valid Contract" to listOf(
                        "Offer and unqualified Acceptance create an agreement.",
                        "Lawful Consideration (quid pro quo) and capacity of parties are mandatory.",
                        "Free Consent: Absence of coercion, undue influence, fraud, or misrepresentation."
                    ),
                    "2. Sale of Goods & Negotiable Instruments" to listOf(
                        "Conditions are stipulations essential to the main purpose of the contract.",
                        "Warranties are collateral stipulations; breach allows damages rather than repudiation.",
                        "Promissory Notes, Bills of Exchange, and Cheques carry presumption of consideration."
                    ),
                    "3. Company Law Principles" to listOf(
                        "Separate Legal Entity: A company is distinct from its shareholders.",
                        "Limited Liability shields personal assets beyond unpaid share capital."
                    )
                )
            ),
            StarterGuide(
                subject = Subject.BUSINESS_ECONOMICS,
                title = "Demand Elasticity & Market Structures",
                fileName = "Business_Economics_Notes.pdf",
                sections = listOf(
                    "1. Law of Demand & Elasticity" to listOf(
                        "Price Elasticity of Demand (Ed) = % Change in Quantity / % Change in Price.",
                        "Elastic Demand (|Ed| > 1): Total revenue rises when price falls.",
                        "Inelastic Demand (|Ed| < 1): Necessities exhibit lower sensitivity to price shifts."
                    ),
                    "2. Production & Cost Curves" to listOf(
                        "Marginal Cost (MC) intersects Average Total Cost (ATC) at ATC's minimum point.",
                        "Law of Variable Proportions explains rising then diminishing marginal returns."
                    ),
                    "3. Market Structures" to listOf(
                        "Perfect Competition: Price takers, P = MC = MR in long-run equilibrium.",
                        "Monopoly & Oligopoly: Price makers with barriers to entry and strategic interdependence."
                    )
                )
            ),
            StarterGuide(
                subject = Subject.QUANTITATIVE_APTITUDE,
                title = "Time Value of Money & Probability",
                fileName = "Quantitative_Aptitude_Formulas.pdf",
                sections = listOf(
                    "1. Ratio, Proportion & Indices" to listOf(
                        "Compound Interest: A = P (1 + r / n)^(n * t).",
                        "Effective Annual Rate (EAR) = (1 + r / m)^m - 1.",
                        "Future Value of Ordinary Annuity: FV = PMT * [((1 + i)^n - 1) / i]."
                    ),
                    "2. Permutations, Combinations & Probability" to listOf(
                        "nPr = n! / (n - r)! for ordered arrangements.",
                        "nCr = n! / (r! * (n - r)!) for unordered selections.",
                        "Bayes Theorem: P(A|B) = [P(B|A) * P(A)] / P(B)."
                    ),
                    "3. Measures of Central Tendency & Dispersion" to listOf(
                        "Variance = Sum((xi - mean)^2) / N; Standard Deviation = sqrt(Variance).",
                        "Coefficient of Variation (CV) = (Standard Deviation / Mean) * 100."
                    )
                )
            )
        )

        val now = System.currentTimeMillis()
        val createdDocs = mutableListOf<PdfDocument>()

        starterGuides.forEachIndexed { index, guide ->
            val id = UUID.randomUUID().toString()
            val subjectDir = File(rootPdfDir, guide.subject.id).apply { mkdirs() }
            val outFile = File(subjectDir, "$id.pdf")
            createReadableStarterPdf(outFile, guide)

            createdDocs.add(
                PdfDocument(
                    id = id,
                    title = guide.title,
                    fileName = guide.fileName,
                    subjectId = guide.subject.id,
                    localPath = outFile.absolutePath,
                    sizeBytes = outFile.length(),
                    pageCount = 2,
                    addedAtMillis = now - (index * 60_000L)
                )
            )
        }

        writeMetadataLocked(createdDocs)
        prefs.edit().putBoolean("starter_seeded_v1", true).apply()
    }

    private fun createReadableStarterPdf(outFile: File, guide: StarterGuide) {
        val pdf = AndroidPdfDocument()

        val titlePaint = Paint().apply {
            color = Color.rgb(15, 23, 42)
            textSize = 20f
            typeface = Typeface.create(Typeface.SANS_SERIF, Typeface.BOLD)
            isAntiAlias = true
        }
        val kickerPaint = Paint().apply {
            color = guide.subject.accentHex.toInt()
            textSize = 11f
            typeface = Typeface.create(Typeface.SANS_SERIF, Typeface.BOLD)
            isAntiAlias = true
        }
        val headingPaint = Paint().apply {
            color = Color.rgb(30, 41, 59)
            textSize = 14f
            typeface = Typeface.create(Typeface.SANS_SERIF, Typeface.BOLD)
            isAntiAlias = true
        }
        val bodyPaint = Paint().apply {
            color = Color.rgb(51, 65, 85)
            textSize = 11.5f
            typeface = Typeface.create(Typeface.SANS_SERIF, Typeface.NORMAL)
            isAntiAlias = true
        }
        val dividerPaint = Paint().apply {
            color = Color.rgb(226, 232, 240)
            strokeWidth = 1.5f
        }
        val footerPaint = Paint().apply {
            color = Color.rgb(100, 116, 139)
            textSize = 9.5f
            isAntiAlias = true
        }

        // Page 1
        val page1Info = AndroidPdfDocument.PageInfo.Builder(595, 842, 1).create()
        val page1 = pdf.startPage(page1Info)
        val c1 = page1.canvas
        c1.drawColor(Color.WHITE)

        var y = 64f
        c1.drawText("TRIVAN EMPIRE  ·  ${guide.subject.code}  ·  ${guide.subject.title.uppercase()}", 48f, y, kickerPaint)
        y += 28f
        c1.drawText(guide.title, 48f, y, titlePaint)
        y += 18f
        c1.drawLine(48f, y, 547f, y, dividerPaint)
        y += 32f

        guide.sections.take(2).forEach { (sectionTitle, bullets) ->
            c1.drawText(sectionTitle, 48f, y, headingPaint)
            y += 22f
            bullets.forEach { line ->
                c1.drawText("•  $line", 56f, y, bodyPaint)
                y += 20f
            }
            y += 18f
        }
        c1.drawText("Trivan Empire Local Study Library  ·  Page 1 of 2", 48f, 792f, footerPaint)
        pdf.finishPage(page1)

        // Page 2
        val page2Info = AndroidPdfDocument.PageInfo.Builder(595, 842, 2).create()
        val page2 = pdf.startPage(page2Info)
        val c2 = page2.canvas
        c2.drawColor(Color.WHITE)

        y = 64f
        c2.drawText("${guide.subject.title}  ·  Continued", 48f, y, kickerPaint)
        y += 24f
        guide.sections.drop(2).forEach { (sectionTitle, bullets) ->
            c2.drawText(sectionTitle, 48f, y, headingPaint)
            y += 22f
            bullets.forEach { line ->
                c2.drawText("•  $line", 56f, y, bodyPaint)
                y += 20f
            }
            y += 18f
        }

        c2.drawLine(48f, y + 8f, 547f, y + 8f, dividerPaint)
        y += 34f
        c2.drawText("Study Checklist", 48f, y, headingPaint)
        y += 22f
        c2.drawText("•  Upload your own textbooks, question banks, and class PDFs using the + button.", 56f, y, bodyPaint)
        y += 20f
        c2.drawText("•  All uploaded PDFs are stored privately on your phone for instant offline reading.", 56f, y, bodyPaint)
        y += 20f
        c2.drawText("•  Use the search bar to locate formulas, statutes, and chapters across all 4 subjects.", 56f, y, bodyPaint)
        c2.drawText("Trivan Empire Local Study Library  ·  Page 2 of 2", 48f, 792f, footerPaint)
        pdf.finishPage(page2)

        FileOutputStream(outFile).use { fos ->
            pdf.writeTo(fos)
        }
        pdf.close()
    }

    private data class StarterGuide(
        val subject: Subject,
        val title: String,
        val fileName: String,
        val sections: List<Pair<String, List<String>>>
    )
}
