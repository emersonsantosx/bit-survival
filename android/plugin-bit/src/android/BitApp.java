package com.bitsurvival.app;

import android.app.Activity;
import android.content.Intent;
import android.content.pm.PackageInfo;
import android.content.res.Configuration;
import android.graphics.Bitmap;
import android.graphics.Insets;
import android.graphics.Rect;
import android.net.Uri;
import android.os.Build;
import android.os.Handler;
import android.os.Looper;
import android.util.DisplayMetrics;
import android.view.DisplayCutout;
import android.view.View;
import android.view.PixelCopy;
import android.view.Window;
import android.view.WindowInsets;
import android.view.WindowManager;
import android.webkit.WebSettings;
import android.webkit.WebView;

import org.apache.cordova.CallbackContext;
import org.apache.cordova.CordovaPlugin;
import org.apache.cordova.PluginResult;
import org.json.JSONArray;
import org.json.JSONException;
import org.json.JSONObject;

import java.io.OutputStream;
import java.nio.charset.StandardCharsets;

/**
 * Ajustes de tela do app: tela sempre acesa, tela cheia imersiva usando tambem a area da camera, e aviso ao jogo (android/app.js)
 * de quanto a camera ocupa em cada lado e de quanto o teclado cobre, tudo em px do jogo.
 * Tambem abre a janela "salvar como" do Android para o backup dos saves (acao "salvar"), sem pedir permissao nenhuma ao jogador.
 */
public class BitApp extends CordovaPlugin {
    private static final int PEDIDO_SALVAR = 7101;
    private CallbackContext ouvinte;
    private String ultimo = "";
    private CallbackContext salvarRetorno;
    private String salvarTexto;

    @Override
    protected void pluginInitialize() {
        cordova.getActivity().runOnUiThread(() -> {
            Window janela = cordova.getActivity().getWindow();
            janela.addFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON);
            if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.P) {
                WindowManager.LayoutParams p = janela.getAttributes();
                p.layoutInDisplayCutoutMode = WindowManager.LayoutParams.LAYOUT_IN_DISPLAY_CUTOUT_MODE_SHORT_EDGES;
                janela.setAttributes(p);
            }
            telaCheia();
            // a musica do menu toca ao abrir o app, sem esperar um toque na tela
            if (webView.getView() instanceof WebView) {
                WebView wv = (WebView) webView.getView();
                wv.getSettings().setMediaPlaybackRequiresUserGesture(false);
                travarZoom(wv);
            }
            View raiz = janela.getDecorView();
            raiz.getViewTreeObserver().addOnGlobalLayoutListener(() -> avisar(false));
            raiz.setOnApplyWindowInsetsListener((v, insets) -> {
                v.post(() -> avisar(false));
                return v.onApplyWindowInsets(insets);
            });
        });
    }

    @Override
    public void onResume(boolean multitasking) {
        super.onResume(multitasking);
        cordova.getActivity().runOnUiThread(() -> {
            telaCheia();
            if (webView.getView() instanceof WebView) {
                travarZoom((WebView) webView.getView());
            }
        });
    }

    /**
     * O jogo e desenhado para a tela inteira e nao tem zoom de pagina. Sem travar aqui, o WebView pode nascer
     * com zoom visual maior que 1 (ou guardar um zoom de gesto anterior): tudo aparece ampliado a partir do
     * canto superior esquerdo, com botoes cortados a direita, e nenhum gesto desfaz. Escala inicial 100,
     * sem suporte a zoom e texto no tamanho padrao, sempre.
     */
    private void travarZoom(WebView wv) {
        WebSettings cfg = wv.getSettings();
        cfg.setSupportZoom(false);
        cfg.setBuiltInZoomControls(false);
        cfg.setDisplayZoomControls(false);
        cfg.setTextZoom(100);
        cfg.setUseWideViewPort(true);
        cfg.setLoadWithOverviewMode(false);
        wv.setInitialScale(100);
    }

    /** Esconde as barras do sistema; deslizar na borda mostra as barras por um instante. */
    @SuppressWarnings("deprecation")
    private void telaCheia() {
        cordova.getActivity().getWindow().getDecorView().setSystemUiVisibility(
                View.SYSTEM_UI_FLAG_LAYOUT_STABLE
                        | View.SYSTEM_UI_FLAG_LAYOUT_HIDE_NAVIGATION
                        | View.SYSTEM_UI_FLAG_LAYOUT_FULLSCREEN
                        | View.SYSTEM_UI_FLAG_HIDE_NAVIGATION
                        | View.SYSTEM_UI_FLAG_FULLSCREEN
                        | View.SYSTEM_UI_FLAG_IMMERSIVE_STICKY);
    }

    @Override
    public boolean execute(String action, JSONArray args, CallbackContext callbackContext) {
        if ("salvar".equals(action)) {
            String nome = args.optString(0, "backup.json");
            String texto = args.optString(1, "");
            if (texto.isEmpty()) {
                callbackContext.error("vazio");
                return true;
            }
            salvarRetorno = callbackContext;
            salvarTexto = texto;
            Intent pedido = new Intent(Intent.ACTION_CREATE_DOCUMENT);
            pedido.addCategory(Intent.CATEGORY_OPENABLE);
            pedido.setType("application/json");
            pedido.putExtra(Intent.EXTRA_TITLE, nome);
            cordova.startActivityForResult(this, pedido, PEDIDO_SALVAR);
            return true;
        }
        if ("reflow".equals(action)) {
            // DIAGNOSTICO: tentativas de fazer o WebView refazer a escala (botoes do painel de android/diag.js)
            final int modo = args.optInt(0, 1);
            cordova.getActivity().runOnUiThread(() -> {
                try {
                    callbackContext.success(reflow(modo));
                } catch (Exception e) {
                    callbackContext.error(String.valueOf(e));
                }
            });
            return true;
        }
        if ("pixel".equals(action)) {
            // DIAGNOSTICO: copia os pixels reais da janela e procura as molduras do painel, para ver se o app desenha o lado direito/baixo
            cordova.getActivity().runOnUiThread(() -> pixel(callbackContext));
            return true;
        }
        if ("diag".equals(action)) {
            // DIAGNOSTICO DE ESCALA (branch ajuste/apk-diagnostico-escala): numeros reais do Android para comparar com os do jogo
            cordova.getActivity().runOnUiThread(() -> callbackContext.success(diagnostico()));
            return true;
        }
        if (!"observar".equals(action)) {
            return false;
        }
        cordova.getActivity().runOnUiThread(() -> {
            ouvinte = callbackContext;
            avisar(true);
        });
        return true;
    }

    /** O jogador escolheu (ou nao) onde guardar o arquivo do backup. */
    @Override
    public void onActivityResult(int requestCode, int resultCode, Intent intent) {
        if (requestCode != PEDIDO_SALVAR) {
            super.onActivityResult(requestCode, resultCode, intent);
            return;
        }
        final CallbackContext retorno = salvarRetorno;
        final String texto = salvarTexto;
        salvarRetorno = null;
        salvarTexto = null;
        if (retorno == null || texto == null) {
            return;
        }
        if (resultCode != Activity.RESULT_OK || intent == null || intent.getData() == null) {
            retorno.error("cancelado");
            return;
        }
        final Uri destino = intent.getData();
        cordova.getThreadPool().execute(() -> {
            try (OutputStream saida = cordova.getActivity().getContentResolver().openOutputStream(destino, "wt")) {
                if (saida == null) {
                    retorno.error("falhou");
                    return;
                }
                saida.write(texto.getBytes(StandardCharsets.UTF_8));
                saida.flush();
                retorno.success();
            } catch (Exception e) {
                retorno.error("falhou");
            }
        });
    }

    private static void poe(JSONObject o, String k, Object v) {
        try {
            o.put(k, v);
        } catch (JSONException e) {
            // campo some do diagnostico
        }
    }

    private static JSONObject retangulo(int a, int b, int c, int d, String ka, String kb, String kc, String kd) {
        JSONObject o = new JSONObject();
        poe(o, ka, a);
        poe(o, kb, b);
        poe(o, kc, c);
        poe(o, kd, d);
        return o;
    }

    /** Tudo o que o Android sabe sobre o tamanho do WebView, da janela, da tela, das barras e da camera. Cada bloco falha sozinho. */
    @SuppressWarnings("deprecation")
    private JSONObject diagnostico() {
        JSONObject o = new JSONObject();
        Activity at = cordova.getActivity();
        poe(o, "sdk", Build.VERSION.SDK_INT);
        poe(o, "modelo", Build.MANUFACTURER + " " + Build.MODEL);
        try {
            View wvv = webView.getView();
            JSONObject w = new JSONObject();
            poe(w, "w", wvv.getWidth());
            poe(w, "h", wvv.getHeight());
            int[] xy = new int[2];
            wvv.getLocationOnScreen(xy);
            poe(w, "x", xy[0]);
            poe(w, "y", xy[1]);
            if (wvv.getParent() instanceof View) {
                View pai = (View) wvv.getParent();
                poe(o, "pai", retangulo(pai.getWidth(), pai.getHeight(), 0, 0, "w", "h", "x", "y"));
            }
            if (wvv instanceof WebView) {
                WebView wv = (WebView) wvv;
                poe(w, "escala", (double) wv.getScale());
                WebSettings cfg = wv.getSettings();
                poe(w, "textZoom", cfg.getTextZoom());
                poe(w, "wide", cfg.getUseWideViewPort());
                poe(w, "overview", cfg.getLoadWithOverviewMode());
                if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
                    PackageInfo pi = WebView.getCurrentWebViewPackage();
                    if (pi != null) {
                        poe(o, "webview", pi.packageName + " " + pi.versionName);
                    }
                }
            }
            poe(o, "wv", w);
        } catch (Exception e) {
            poe(o, "wvErro", String.valueOf(e));
        }
        try {
            View raiz = at.getWindow().getDecorView();
            poe(o, "decor", retangulo(raiz.getWidth(), raiz.getHeight(), 0, 0, "w", "h", "x", "y"));
            Window janela = at.getWindow();
            WindowManager.LayoutParams p = janela.getAttributes();
            poe(o, "flags", p.flags);
            if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.P) {
                poe(o, "modoCamera", p.layoutInDisplayCutoutMode);
            }
            poe(o, "uiFlags", raiz.getSystemUiVisibility());
            if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.M) {
                WindowInsets ins = raiz.getRootWindowInsets();
                if (ins != null) {
                    poe(o, "barrasAntigo", retangulo(ins.getSystemWindowInsetLeft(), ins.getSystemWindowInsetTop(), ins.getSystemWindowInsetRight(), ins.getSystemWindowInsetBottom(), "l", "t", "r", "b"));
                    if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.R) {
                        Insets s = ins.getInsets(WindowInsets.Type.systemBars());
                        poe(o, "barras", retangulo(s.left, s.top, s.right, s.bottom, "l", "t", "r", "b"));
                        Insets si = ins.getInsetsIgnoringVisibility(WindowInsets.Type.systemBars());
                        poe(o, "barrasMax", retangulo(si.left, si.top, si.right, si.bottom, "l", "t", "r", "b"));
                    }
                    if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.P) {
                        DisplayCutout c = ins.getDisplayCutout();
                        if (c != null) {
                            poe(o, "camera", retangulo(c.getSafeInsetLeft(), c.getSafeInsetTop(), c.getSafeInsetRight(), c.getSafeInsetBottom(), "l", "t", "r", "b"));
                        }
                    }
                }
            }
            if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.R) {
                Rect atual = at.getWindowManager().getCurrentWindowMetrics().getBounds();
                Rect maxima = at.getWindowManager().getMaximumWindowMetrics().getBounds();
                poe(o, "janela", retangulo(atual.width(), atual.height(), atual.left, atual.top, "w", "h", "x", "y"));
                poe(o, "janelaMax", retangulo(maxima.width(), maxima.height(), 0, 0, "w", "h", "x", "y"));
            }
        } catch (Exception e) {
            poe(o, "janelaErro", String.valueOf(e));
        }
        try {
            DisplayMetrics real = new DisplayMetrics();
            at.getWindowManager().getDefaultDisplay().getRealMetrics(real);
            JSONObject r = retangulo(real.widthPixels, real.heightPixels, real.densityDpi, 0, "w", "h", "dpi", "x");
            poe(r, "den", (double) real.density);
            poe(o, "real", r);
            if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.M) {
                android.view.Display.Mode dm = at.getWindowManager().getDefaultDisplay().getMode();
                poe(o, "fisica", retangulo(dm.getPhysicalWidth(), dm.getPhysicalHeight(), 0, 0, "w", "h", "x", "y"));
            }
            DisplayMetrics app = at.getResources().getDisplayMetrics();
            JSONObject a = retangulo(app.widthPixels, app.heightPixels, app.densityDpi, 0, "w", "h", "dpi", "x");
            poe(a, "den", (double) app.density);
            poe(o, "app", a);
            Configuration c = at.getResources().getConfiguration();
            JSONObject k = retangulo(c.screenWidthDp, c.screenHeightDp, c.smallestScreenWidthDp, c.orientation, "w", "h", "sw", "or");
            poe(k, "fonte", (double) c.fontScale);
            poe(k, "dpi", c.densityDpi);
            poe(o, "cfg", k);
        } catch (Exception e) {
            poe(o, "telaErro", String.valueOf(e));
        }
        return o;
    }

    private static boolean moldura(int[] px) {
        int n = 0;
        for (int p : px) {
            int r = (p >> 16) & 255, g = (p >> 8) & 255, b = p & 255;
            if ((r > 230 && g < 90 && b < 90) || (g > 230 && r < 100 && b < 140)) {
                n++;
            }
        }
        return n > px.length * 0.6;
    }

    private void pixel(final CallbackContext cb) {
        if (Build.VERSION.SDK_INT < Build.VERSION_CODES.O) {
            cb.error("api");
            return;
        }
        try {
            Window janela = cordova.getActivity().getWindow();
            View raiz = janela.getDecorView();
            final int w = raiz.getWidth(), h = raiz.getHeight();
            if (w <= 0 || h <= 0) {
                cb.error("sem tamanho");
                return;
            }
            final Bitmap bmp = Bitmap.createBitmap(w, h, Bitmap.Config.ARGB_8888);
            PixelCopy.request(janela, bmp, resultado -> {
                try {
                    JSONObject o = new JSONObject();
                    poe(o, "res", resultado);
                    poe(o, "w", w);
                    poe(o, "h", h);
                    if (resultado == PixelCopy.SUCCESS) {
                        int dir = -1, esq = -1, topo = -1, baixo = -1;
                        int[] col = new int[h];
                        for (int x = w - 1; x >= Math.max(0, w - 90); x--) {
                            bmp.getPixels(col, 0, 1, x, 0, 1, h);
                            if (moldura(col)) {
                                dir = w - 1 - x;
                                break;
                            }
                        }
                        for (int x = 0; x < Math.min(w, 90); x++) {
                            bmp.getPixels(col, 0, 1, x, 0, 1, h);
                            if (moldura(col)) {
                                esq = x;
                                break;
                            }
                        }
                        int[] lin = new int[w];
                        for (int y = h - 1; y >= Math.max(0, h - 90); y--) {
                            bmp.getPixels(lin, 0, w, 0, y, w, 1);
                            if (moldura(lin)) {
                                baixo = h - 1 - y;
                                break;
                            }
                        }
                        for (int y = 0; y < Math.min(h, 90); y++) {
                            bmp.getPixels(lin, 0, w, 0, y, w, 1);
                            if (moldura(lin)) {
                                topo = y;
                                break;
                            }
                        }
                        poe(o, "esq", esq);
                        poe(o, "dir", dir);
                        poe(o, "topo", topo);
                        poe(o, "baixo", baixo);
                    }
                    bmp.recycle();
                    cb.success(o);
                } catch (Exception e) {
                    cb.error(String.valueOf(e));
                }
            }, new Handler(Looper.getMainLooper()));
        } catch (Exception e) {
            cb.error(String.valueOf(e));
        }
    }

    private String reflow(int modo) {
        final View v = webView.getView();
        View raiz = cordova.getActivity().getWindow().getDecorView();
        if (modo == 1) {
            v.requestLayout();
            v.invalidate();
            raiz.requestApplyInsets();
            return "layout";
        }
        if (modo == 2 && v instanceof WebView) {
            ((WebView) v).setInitialScale(0);
            return "escala0";
        }
        if (modo == 3 && v instanceof WebView) {
            final WebSettings s = ((WebView) v).getSettings();
            s.setUseWideViewPort(false);
            v.postDelayed(() -> s.setUseWideViewPort(true), 150);
            return "wide";
        }
        if (modo == 4) {
            v.setVisibility(View.INVISIBLE);
            v.postDelayed(() -> v.setVisibility(View.VISIBLE), 150);
            return "visivel";
        }
        return "nada";
    }

    private void avisar(boolean sempre) {
        if (ouvinte == null) {
            return;
        }
        View raiz = cordova.getActivity().getWindow().getDecorView();
        int altura = raiz.getHeight();
        if (altura <= 0) {
            return;
        }
        int esq = 0;
        int dir = 0;
        int teclado = 0;
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.M) {
            WindowInsets insets = raiz.getRootWindowInsets();
            if (insets != null && Build.VERSION.SDK_INT >= Build.VERSION_CODES.P) {
                DisplayCutout recorte = insets.getDisplayCutout();
                if (recorte != null) {
                    esq = recorte.getSafeInsetLeft();
                    dir = recorte.getSafeInsetRight();
                }
            }
            if (insets != null && Build.VERSION.SDK_INT >= Build.VERSION_CODES.R
                    && insets.isVisible(WindowInsets.Type.ime())) {
                teclado = insets.getInsets(WindowInsets.Type.ime()).bottom;
            }
        }
        // Android mais antigo: o teclado aparece como a parte de baixo que deixou de ser visivel
        Rect visivel = new Rect();
        raiz.getWindowVisibleDisplayFrame(visivel);
        int coberto = altura - visivel.bottom;
        if (coberto > altura / 5) {
            teclado = Math.max(teclado, coberto);
        }
        float densidade = cordova.getActivity().getResources().getDisplayMetrics().density;
        try {
            JSONObject o = new JSONObject();
            o.put("esq", Math.ceil(esq / densidade));
            o.put("dir", Math.ceil(dir / densidade));
            o.put("teclado", Math.round(teclado / densidade));
            o.put("altura", Math.round(altura / densidade));
            String texto = o.toString();
            if (!sempre && texto.equals(ultimo)) {
                return;
            }
            ultimo = texto;
            PluginResult resposta = new PluginResult(PluginResult.Status.OK, o);
            resposta.setKeepCallback(true);
            ouvinte.sendPluginResult(resposta);
        } catch (JSONException e) {
            // sem os numeros o jogo continua com margem zero
        }
    }
}
