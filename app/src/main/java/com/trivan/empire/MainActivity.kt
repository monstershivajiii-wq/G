package com.trivan.empire

import android.os.Bundle
import androidx.activity.ComponentActivity
import androidx.activity.compose.setContent
import androidx.activity.enableEdgeToEdge
import com.trivan.empire.ui.TrivanEmpireApp
import com.trivan.empire.ui.theme.TrivanEmpireTheme

class MainActivity : ComponentActivity() {
    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        enableEdgeToEdge()
        setContent {
            TrivanEmpireTheme {
                TrivanEmpireApp()
            }
        }
    }
}
