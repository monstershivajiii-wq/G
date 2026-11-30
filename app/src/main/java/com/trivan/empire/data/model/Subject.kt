package com.trivan.empire.data.model

enum class Subject(
    val id: String,
    val title: String,
    val code: String,
    val description: String,
    val accentHex: Long,
    val containerHex: Long
) {
    ACCOUNTING(
        id = "accounting",
        title = "Accounting",
        code = "ACC 101",
        description = "Financial statements, ledgers, cost accounting & auditing",
        accentHex = 0xFF0F766E,
        containerHex = 0xFFCCFBF1
    ),
    BUSINESS_LAW(
        id = "business_law",
        title = "Business Law",
        code = "LAW 102",
        description = "Contracts, corporate governance, sales & commercial statutes",
        accentHex = 0xFF1D4ED8,
        containerHex = 0xFFDBEAFE
    ),
    BUSINESS_ECONOMICS(
        id = "business_economics",
        title = "Business Economics",
        code = "ECO 103",
        description = "Microeconomics, demand analysis, market pricing & macro policy",
        accentHex = 0xFFB45309,
        containerHex = 0xFFFEF3C7
    ),
    QUANTITATIVE_APTITUDE(
        id = "quantitative_aptitude",
        title = "Quantitative Aptitude",
        code = "QNT 104",
        description = "Calculus, probability, time value of money & statistical methods",
        accentHex = 0xFF6D28D9,
        containerHex = 0xFFEDE9FE
    );

    companion object {
        fun fromId(id: String): Subject {
            return entries.firstOrNull { it.id == id } ?: ACCOUNTING
        }
    }
}
