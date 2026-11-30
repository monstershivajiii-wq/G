package com.trivan.empire.ui.theme

import androidx.compose.foundation.isSystemInDarkTheme
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.darkColorScheme
import androidx.compose.material3.lightColorScheme
import androidx.compose.runtime.Composable
import androidx.compose.ui.graphics.Color

private val LightColors = lightColorScheme(
    primary = ObsidianSlate,
    onPrimary = Color.White,
    primaryContainer = WarmAmberLight,
    onPrimaryContainer = ObsidianSlate,
    secondary = WarmAmber,
    onSecondary = Color.White,
    background = CrispCanvas,
    onBackground = ObsidianSlate,
    surface = SurfaceWhite,
    onSurface = ObsidianSlate,
    surfaceVariant = Color(0xFFF1F5F9),
    onSurfaceVariant = MutedSlate,
    outline = HairlineBorder,
    error = Color(0xFFDC2626),
    onError = Color.White
)

private val DarkColors = darkColorScheme(
    primary = Color(0xFFF59E0B),
    onPrimary = ObsidianSlate,
    primaryContainer = DarkSurfaceVariant,
    onPrimaryContainer = DarkTextPrimary,
    secondary = WarmAmber,
    onSecondary = ObsidianSlate,
    background = DarkCanvas,
    onBackground = DarkTextPrimary,
    surface = DarkSurface,
    onSurface = DarkTextPrimary,
    surfaceVariant = DarkSurfaceVariant,
    onSurfaceVariant = DarkTextMuted,
    outline = DarkBorder,
    error = Color(0xFFF87171),
    onError = ObsidianSlate
)

@Composable
fun TrivanEmpireTheme(
    darkTheme: Boolean = isSystemInDarkTheme(),
    content: @Composable () -> Unit
) {
    MaterialTheme(
        colorScheme = if (darkTheme) DarkColors else LightColors,
        typography = TrivanTypography,
        content = content
    )
}
