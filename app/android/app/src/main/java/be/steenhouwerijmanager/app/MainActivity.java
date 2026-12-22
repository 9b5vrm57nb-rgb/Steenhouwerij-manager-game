package be.steenhouwerijmanager.app;

import android.content.res.Configuration;
import android.os.Bundle;
import android.view.Window;
import android.webkit.WebView;
import androidx.activity.EdgeToEdge;
import androidx.core.view.WindowCompat;
import androidx.core.view.WindowInsetsControllerCompat;
import com.getcapacitor.BridgeActivity;
import com.getcapacitor.WebViewListener;

public class MainActivity extends BridgeActivity {

    @Override
    protected void onCreate(Bundle savedInstanceState) {
        registerPlugin(CloudSavePlugin.class);
        super.onCreate(savedInstanceState);
        EdgeToEdge.enable(this);
        paintBars();
        // Capacitor zet de balken bij het opstarten op de standaardkleur: daarna nog eens instellen.
        getBridge().addWebViewListener(
            new WebViewListener() {
                @Override
                public void onPageLoaded(WebView webView) {
                    webView.post(MainActivity.this::paintBars);
                }
            }
        );
    }

    @Override
    public void onConfigurationChanged(Configuration newConfig) {
        super.onConfigurationChanged(newConfig);
        getWindow().getDecorView().post(this::paintBars);
    }

    /** Bovenaan paars met lichte tekens, onderaan wit met donkere tekens, zoals het spel zelf. */
    private void paintBars() {
        Window window = getWindow();
        window.getDecorView().setBackgroundResource(R.drawable.achtergrond);
        WindowInsetsControllerCompat bars = WindowCompat.getInsetsController(window, window.getDecorView());
        bars.setAppearanceLightStatusBars(false);
        bars.setAppearanceLightNavigationBars(true);
    }
}
