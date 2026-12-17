package com.bitsurvival.game;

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

import androidx.core.view.WindowCompat;
import androidx.core.view.WindowInsetsCompat;
import androidx.core.view.WindowInsetsControllerCompat;

import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;

import java.io.OutputStream;
import java.nio.charset.StandardCharsets;
import java.util.concurrent.Executors;

/**
 * Ajustes de tela do app: tela sempre acesa, tela cheia imersiva usando tambem a area da camera, e aviso ao jogo (ponte/app.js)
 * de quanto a camera ocupa em cada lado e de quanto o teclado cobre, tudo em px do jogo.
 * Tambem abre a janela "salvar como" do Android para o backup dos saves (metodo "salvar"), sem pedir permissao nenhuma ao jogador.
 * E a mesma logica do antigo plugin do Cordova, so a casca mudou.
 */
@CapacitorPlugin(name = "BitApp")
public class BitAppPlugin extends Plugin {
    private String ultimo = "";
    private PluginCall salvarRetorno;
    private String salvarTexto;

    @Override
    public void load() {
        getActivity().runOnUiThread(() -> {
            Window janela = getActivity().getWindow();
            janela.addFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON);
            if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.P) {
                WindowManager.LayoutParams p = janela.getAttributes();
                p.layoutInDisplayCutoutMode = WindowManager.LayoutParams.LAYOUT_IN_DISPLAY_CUTOUT_MODE_SHORT_EDGES;
                janela.setAttributes(p);
            }
            telaCheia();
            // a musica do menu toca ao abrir o app, sem esperar um toque na tela
            WebView wv = getBridge().getWebView();
            if (wv != null) {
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
    protected void handleOnResume() {
        super.handleOnResume();
        getActivity().runOnUiThread(() -> {
            telaCheia();
            WebView wv = getBridge().getWebView();
            if (wv != null) {
                travarZoom(wv);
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
        // Igual ao Cordova: sem isso o WebView usa o algoritmo padrao, que infla o texto por
        // heuristica (fonte alta e estranha, fora da grade pixel). NORMAL = sem inflacao.
        cfg.setLayoutAlgorithm(WebSettings.LayoutAlgorithm.NORMAL);
        cfg.setUseWideViewPort(true);
        cfg.setLoadWithOverviewMode(false);
        wv.setInitialScale(100);
    }

    /** Esconde as barras do sistema; deslizar na borda mostra as barras por um instante.
     *  As flags SYSTEM_UI_FLAG antigas viraram no-op em apps com alvo API 35+ (a barra de status
     *  ficava visivel por cima do jogo); o caminho atual e o WindowInsetsController. */
    private void telaCheia() {
        Window janela = getActivity().getWindow();
        WindowCompat.setDecorFitsSystemWindows(janela, false);
        WindowInsetsControllerCompat controle =
                WindowCompat.getInsetsController(janela, janela.getDecorView());
        controle.setSystemBarsBehavior(
                WindowInsetsControllerCompat.BEHAVIOR_SHOW_TRANSIENT_BARS_BY_SWIPE);
        controle.hide(WindowInsetsCompat.Type.systemBars());
    }

    /** O jogo pede os dados da camera e do teclado: manda o estado atual e segue avisando a cada mudanca. */
    @PluginMethod
    public void observar(PluginCall call) {
        getActivity().runOnUiThread(() -> avisar(true));
        call.resolve();
    }

    /** Janela "salvar como" do Android para o backup dos saves. */
    @PluginMethod
    public void salvar(PluginCall call) {
        String nome = call.getString("nome", "backup.json");
        String texto = call.getString("texto", "");
        if (texto == null || texto.isEmpty()) {
            call.reject("vazio", "vazio");
            return;
        }
        salvarRetorno = call;
        salvarTexto = texto;
        Intent pedido = new Intent(Intent.ACTION_CREATE_DOCUMENT);
        pedido.addCategory(Intent.CATEGORY_OPENABLE);
        pedido.setType("application/json");
        pedido.putExtra(Intent.EXTRA_TITLE, nome);
        startActivityForResult(call, pedido, "salvarResultado");
    }

    /** O jogador escolheu (ou nao) onde guardar o arquivo do backup. */
    @com.getcapacitor.annotation.ActivityCallback
    private void salvarResultado(PluginCall call, androidx.activity.result.ActivityResult resultado) {
        final PluginCall retorno = salvarRetorno != null ? salvarRetorno : call;
        final String texto = salvarTexto;
        salvarRetorno = null;
        salvarTexto = null;
        if (retorno == null || texto == null) {
            return;
        }
        Intent intent = resultado.getData();
        if (resultado.getResultCode() != Activity.RESULT_OK || intent == null || intent.getData() == null) {
            retorno.reject("cancelado", "cancelado");
            return;
        }
        final Uri destino = intent.getData();
        Executors.newSingleThreadExecutor().execute(() -> {
            try (OutputStream saida = getActivity().getContentResolver().openOutputStream(destino, "wt")) {
                if (saida == null) {
                    retorno.reject("falhou", "falhou");
                    return;
                }
                saida.write(texto.getBytes(StandardCharsets.UTF_8));
                saida.flush();
                retorno.resolve();
            } catch (Exception e) {
                retorno.reject("falhou", "falhou");
            }
        });
    }

    private void avisar(boolean sempre) {
        View raiz = getActivity().getWindow().getDecorView();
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
        float densidade = getActivity().getResources().getDisplayMetrics().density;
        JSObject o = new JSObject();
        o.put("esq", Math.ceil(esq / densidade));
        o.put("dir", Math.ceil(dir / densidade));
        o.put("teclado", Math.round(teclado / densidade));
        o.put("altura", Math.round(altura / densidade));
        String texto = o.toString();
        if (!sempre && texto.equals(ultimo)) {
            return;
        }
        ultimo = texto;
        notifyListeners("tela", o);
    }
}
