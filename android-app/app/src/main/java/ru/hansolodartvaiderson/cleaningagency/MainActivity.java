package ru.hansolodartvaiderson.cleaningagency;

import android.app.Activity;
import android.graphics.Color;
import android.graphics.Typeface;
import android.graphics.drawable.GradientDrawable;
import android.net.http.SslError;
import android.os.Bundle;
import android.view.Gravity;
import android.view.View;
import android.webkit.SslErrorHandler;
import android.webkit.WebResourceError;
import android.webkit.WebResourceRequest;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.webkit.WebViewClient;
import android.widget.Button;
import android.widget.FrameLayout;
import android.widget.LinearLayout;
import android.widget.ProgressBar;
import android.widget.TextView;

public class MainActivity extends Activity {

    private static final String HOST = "192.168.1.70";
    private static final String HTTPS_URL = "https://192.168.1.70:8000/client/";
    private static final String HTTP_FALLBACK = "http://192.168.1.70:8001/client/";

    private WebView webView;
    private FrameLayout root;
    private Button retryButton;
    private ProgressBar progress;
    private View overlayView;
    private int attempt = 0;          // 0 = HTTPS, 1 = HTTP fallback
    private boolean errorHandled = false;

    @Override
    protected void onCreate(Bundle savedInstanceState) {
        super.onCreate(savedInstanceState);

        root = new FrameLayout(this);

        // --- WebView ---
        webView = new WebView(this);
        WebSettings s = webView.getSettings();
        s.setJavaScriptEnabled(true);
        s.setDomStorageEnabled(true);
        s.setLoadWithOverviewMode(true);
        s.setUseWideViewPort(true);
        s.setAllowFileAccess(false);
        s.setMixedContentMode(WebSettings.MIXED_CONTENT_ALWAYS_ALLOW);
        s.setCacheMode(WebSettings.LOAD_DEFAULT);

        webView.setWebViewClient(new WebViewClient() {

            @Override
            public boolean shouldOverrideUrlLoading(WebView view, WebResourceRequest request) {
                // stay inside the app for all navigation
                return false;
            }

            @Override
            public void onPageStarted(WebView view, String url, android.graphics.Bitmap favicon) {
                errorHandled = false;
                progress.setVisibility(View.VISIBLE);
            }

            @Override
            public void onPageFinished(WebView view, String url) {
                progress.setVisibility(View.GONE);
            }

            @Override
            public void onReceivedSslError(WebView view, SslErrorHandler handler, SslError error) {
                // The app bundles the server's self-signed certificate
                // (res/raw/server_cert.pem) and trusts it via network_security_config.
                // This safety net covers hosts/IP changes after re-issue.
                String url = error.getUrl();
                if (url != null && url.contains(HOST)) {
                    handler.proceed();
                } else {
                    handler.cancel();
                }
            }

            @Override
            public void onReceivedError(WebView view, WebResourceRequest request, WebResourceError error) {
                if (request != null && request.isForMainFrame()) {
                    handleLoadError();
                }
            }

            @SuppressWarnings("deprecation")
            @Override
            public void onReceivedError(WebView view, int errorCode, String description, String failingUrl) {
                if (failingUrl != null && failingUrl.startsWith("http")) {
                    handleLoadError();
                }
            }
        });

        root.addView(webView, new FrameLayout.LayoutParams(
                FrameLayout.LayoutParams.MATCH_PARENT, FrameLayout.LayoutParams.MATCH_PARENT));

        // --- Progress bar (top) ---
        progress = new ProgressBar(this, null, android.R.attr.progressBarStyleHorizontal);
        progress.setProgressTintList(android.content.res.ColorStateList.valueOf(0xFF0F766E));
        progress.setIndeterminate(true);
        FrameLayout.LayoutParams plp = new FrameLayout.LayoutParams(
                FrameLayout.LayoutParams.MATCH_PARENT, (int) (4 * getResources().getDisplayMetrics().density));
        plp.gravity = Gravity.TOP;
        root.addView(progress, plp);

        // --- Retry overlay ---
        LinearLayout overlay = new LinearLayout(this);
        overlay.setOrientation(LinearLayout.VERTICAL);
        overlay.setGravity(Gravity.CENTER);
        overlay.setPadding(48, 48, 48, 48);
        GradientDrawable bg = new GradientDrawable();
        bg.setColor(Color.WHITE);
        bg.setCornerRadius(24 * getResources().getDisplayMetrics().density);
        overlay.setBackground(bg);
        {
            LinearLayout.LayoutParams lp = new LinearLayout.LayoutParams(
                    LinearLayout.LayoutParams.WRAP_CONTENT, LinearLayout.LayoutParams.WRAP_CONTENT);
            lp.gravity = Gravity.CENTER;
            lp.setMargins(40, 40, 40, 40);
            overlay.setLayoutParams(lp);
        }

        TextView title = new TextView(this);
        title.setText("Сервер недоступен");
        title.setTextSize(20);
        title.setTypeface(null, Typeface.BOLD);
        title.setTextColor(Color.rgb(31, 41, 55));
        title.setGravity(Gravity.CENTER);
        overlay.addView(title);

        TextView hint = new TextView(this);
        hint.setText("Не удалось подключиться к серверу клинингового агентства.\n\n"
                + "Проверьте, что:\n"
                + "• компьютер с проектом включён\n"
                + "• сервер запущен (start.cmd)\n"
                + "• телефон и компьютер в одной Wi-Fi сети");
        hint.setTextSize(14);
        hint.setTextColor(Color.rgb(75, 85, 99));
        hint.setGravity(Gravity.CENTER);
        hint.setPadding(16, 24, 16, 24);
        overlay.addView(hint);

        retryButton = new Button(this);
        retryButton.setText("Повторить подключение");
        retryButton.setAllCaps(false);
        retryButton.setTextSize(16);
        retryButton.setTextColor(Color.WHITE);
        GradientDrawable btnBg = new GradientDrawable();
        btnBg.setColor(Color.rgb(15, 118, 110));
        btnBg.setCornerRadius(24 * getResources().getDisplayMetrics().density);
        retryButton.setBackground(btnBg);
        retryButton.setOnClickListener(new View.OnClickListener() {
            @Override
            public void onClick(View v) {
                overlay.setVisibility(View.GONE);
                attempt = 0;
                errorHandled = false;
                load();
            }
        });
        overlay.addView(retryButton);

        root.addView(overlay, new FrameLayout.LayoutParams(
                FrameLayout.LayoutParams.WRAP_CONTENT, FrameLayout.LayoutParams.WRAP_CONTENT, Gravity.CENTER));
        overlay.setVisibility(View.GONE);
        overlayView = overlay;

        setContentView(root);
        load();
    }

    private void load() {
        progress.setVisibility(View.VISIBLE);
        if (attempt == 0) {
            webView.loadUrl(HTTPS_URL);
        } else {
            webView.loadUrl(HTTP_FALLBACK);
        }
    }

    private void handleLoadError() {
        if (errorHandled) return;
        errorHandled = true;
        progress.setVisibility(View.GONE);
        if (attempt < 1) {
            // HTTPS failed -> try the plain HTTP backup port
            attempt = 1;
            load();
        } else {
            // both failed -> show the retry screen
            overlayView.setVisibility(View.VISIBLE);
        }
    }

    @Override
    public void onBackPressed() {
        if (webView.canGoBack()) {
            webView.goBack();
        } else {
            super.onBackPressed();
        }
    }

    @Override
    protected void onDestroy() {
        if (webView != null) {
            webView.destroy();
        }
        super.onDestroy();
    }
}