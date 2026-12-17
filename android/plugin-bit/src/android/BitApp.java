package com.bitsurvival.app;

import android.app.Activity;
import android.content.Intent;
import android.graphics.Rect;
import android.net.Uri;
import android.os.Build;
import android.view.DisplayCutout;
import android.view.View;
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

    /** Pagina carregada (inclusive reabertura com o WebView reaproveitado): reaplicar a trava de
        zoom e a tela cheia, que podem ter sido aplicadas antes da pagina existir ou desfeitas. */
    @Override
    public Object onMessage(String id, Object dados) {
        if ("onPageFinished".equals(id)) {
            cordova.getActivity().runOnUiThread(() -> {
                telaCheia();
                if (webView.getView() instanceof WebView) {
                    travarZoom((WebView) webView.getView());
                }
                avisar(true);
            });
        }
        return super.onMessage(id, dados);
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
